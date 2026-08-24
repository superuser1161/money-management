import { useCallback, useEffect, useRef, useState } from 'react'
import type { CloudBudgetPayload } from '@/lib/cloudSync'
import {
  buildCloudPayload,
  cloudIsNewer,
  fetchCloudBudget,
  syncErrorMessage,
  upsertCloudBudget,
} from '@/lib/cloudSync'
import { getSupabase } from '@/lib/supabase'

const PUSH_DEBOUNCE_MS = 800
const KNOWN_AT_KEY = 'daniel-cloud-updated-at'

export type SyncState = 'idle' | 'syncing' | 'error'

export interface SyncConflict {
  remote: CloudBudgetPayload
  remoteUpdatedAt: string
}

interface UseCloudSyncOptions {
  userId: string | null
  enabled: boolean
  data: CloudBudgetPayload
  onRemote: (payload: CloudBudgetPayload) => void
}

function loadKnownAt(): string | null {
  try {
    return localStorage.getItem(KNOWN_AT_KEY)
  } catch {
    return null
  }
}

function saveKnownAt(value: string | null) {
  try {
    if (value) localStorage.setItem(KNOWN_AT_KEY, value)
    else localStorage.removeItem(KNOWN_AT_KEY)
  } catch {
    /* ignore */
  }
}

function payloadFingerprint(payload: CloudBudgetPayload): string {
  return JSON.stringify(buildCloudPayload(payload))
}

function payloadsEqual(a: CloudBudgetPayload, b: CloudBudgetPayload): boolean {
  return payloadFingerprint(a) === payloadFingerprint(b)
}

export function useCloudSync({
  userId,
  enabled,
  data,
  onRemote,
}: UseCloudSyncOptions) {
  const [syncState, setSyncState] = useState<SyncState>('idle')
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(() =>
    loadKnownAt(),
  )
  const [syncError, setSyncError] = useState<string | null>(null)
  const [conflict, setConflict] = useState<SyncConflict | null>(null)
  const [pendingLocalChanges, setPendingLocalChanges] = useState(false)

  const knownAtRef = useRef<string | null>(loadKnownAt())
  const readyRef = useRef(false)
  const ignoreDataChangeRef = useRef(false)
  const localDirtyRef = useRef(false)
  const pushingRef = useRef(false)
  const syncedFingerprintRef = useRef<string | null>(null)
  const dataRef = useRef(data)
  dataRef.current = data
  const onRemoteRef = useRef(onRemote)
  onRemoteRef.current = onRemote

  const markDirty = useCallback((dirty: boolean) => {
    localDirtyRef.current = dirty
    setPendingLocalChanges(dirty)
  }, [])

  const markSynced = useCallback(
    (updatedAt: string, payload: CloudBudgetPayload = dataRef.current) => {
      knownAtRef.current = updatedAt
      saveKnownAt(updatedAt)
      setLastSyncedAt(updatedAt)
      markDirty(false)
      syncedFingerprintRef.current = payloadFingerprint(payload)
    },
    [markDirty],
  )

  const applyRemote = useCallback(
    (payload: CloudBudgetPayload, updatedAt: string) => {
      ignoreDataChangeRef.current = true
      markDirty(false)
      markSynced(updatedAt, payload)
      onRemoteRef.current(payload)
      setConflict(null)
    },
    [markDirty, markSynced],
  )

  /** Apply / conflict / ignore a remote row. Never conflicts with our own in-flight push. */
  const ingestRemote = useCallback(
    (
      payload: CloudBudgetPayload,
      updatedAt: string,
    ): 'applied' | 'conflict' | 'ignored' => {
      if (!cloudIsNewer(updatedAt, knownAtRef.current)) return 'ignored'

      // Echo of our upsert (realtime/pull can arrive before markSynced).
      if (pushingRef.current) return 'ignored'

      // Same bytes — just advance the sync cursor.
      if (payloadsEqual(payload, dataRef.current)) {
        markSynced(updatedAt, payload)
        setConflict(null)
        return 'ignored'
      }

      if (localDirtyRef.current && readyRef.current) {
        setConflict({
          remote: payload,
          remoteUpdatedAt: updatedAt,
        })
        return 'conflict'
      }

      applyRemote(payload, updatedAt)
      return 'applied'
    },
    [applyRemote, markSynced],
  )

  const pull = useCallback(async (): Promise<
    'applied' | 'seeded' | 'ok' | 'error' | 'conflict'
  > => {
    if (!enabled || !userId) return 'ok'
    if (pushingRef.current) return 'ok'
    setSyncState('syncing')
    setSyncError(null)
    try {
      const row = await fetchCloudBudget(userId)
      if (!row) {
        const updatedAt = new Date().toISOString()
        const saved = await upsertCloudBudget(userId, dataRef.current, updatedAt)
        markSynced(saved.updated_at)
        readyRef.current = true
        setSyncState('idle')
        return 'seeded'
      }

      const result = ingestRemote(row.payload, row.updated_at)
      readyRef.current = true
      setSyncState('idle')
      if (result === 'applied') return 'applied'
      if (result === 'conflict') return 'conflict'
      return 'ok'
    } catch (err) {
      const message = syncErrorMessage(err)
      setSyncError(message)
      setSyncState('error')
      readyRef.current = true
      return 'error'
    }
  }, [enabled, ingestRemote, markSynced, userId])

  const pushNow = useCallback(async () => {
    if (!enabled || !userId || pushingRef.current) return
    pushingRef.current = true
    setSyncState('syncing')
    setSyncError(null)
    let pushed = false
    try {
      const updatedAt = new Date().toISOString()
      const saved = await upsertCloudBudget(userId, dataRef.current, updatedAt)
      markSynced(saved.updated_at)
      setConflict(null)
      setSyncState('idle')
      pushed = true
    } catch (err) {
      const message = syncErrorMessage(err)
      setSyncError(message)
      setSyncState('error')
    } finally {
      pushingRef.current = false
    }
    // Catch a concurrent remote write we ignored while pushing.
    if (pushed) {
      try {
        const row = await fetchCloudBudget(userId)
        if (row) ingestRemote(row.payload, row.updated_at)
      } catch {
        /* follow-up fetch is best-effort */
      }
    }
  }, [enabled, ingestRemote, markSynced, userId])

  const resolveConflict = useCallback(
    async (choice: 'local' | 'remote') => {
      if (!conflict) return
      if (choice === 'remote') {
        applyRemote(conflict.remote, conflict.remoteUpdatedAt)
        return
      }
      await pushNow()
    },
    [applyRemote, conflict, pushNow],
  )

  // Reset readiness when user changes
  useEffect(() => {
    readyRef.current = false
    markDirty(false)
    syncedFingerprintRef.current = null
    setConflict(null)
    if (!enabled || !userId) return

    void pull()

    const supabase = getSupabase()
    if (!supabase) return

    const channel = supabase
      .channel(`user_budgets:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'user_budgets',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const next = payload.new as {
            payload?: CloudBudgetPayload
            updated_at?: string
          } | null
          if (!next?.payload || !next.updated_at) return
          ingestRemote(next.payload, next.updated_at)
        },
      )
      .subscribe()

    const onFocus = () => {
      void pull()
    }
    const onVisibility = () => {
      if (document.visibilityState === 'visible') onFocus()
    }
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onVisibility)
      void supabase.removeChannel(channel)
    }
  }, [enabled, ingestRemote, markDirty, pull, userId])

  // Debounced push after local edits (once initial reconcile finished)
  useEffect(() => {
    if (!enabled || !userId) return

    if (ignoreDataChangeRef.current) {
      ignoreDataChangeRef.current = false
      return
    }
    if (!readyRef.current) return
    if (conflict) return

    // No-op re-renders / post-sync echoes with identical payload.
    if (payloadFingerprint(data) === syncedFingerprintRef.current) {
      markDirty(false)
      return
    }

    markDirty(true)

    const timer = window.setTimeout(() => {
      void pushNow()
    }, PUSH_DEBOUNCE_MS)

    return () => window.clearTimeout(timer)
  }, [conflict, data, enabled, markDirty, pushNow, userId])

  return {
    syncState,
    lastSyncedAt,
    syncError,
    conflict,
    pendingLocalChanges,
    pull,
    pushNow,
    resolveConflict,
  }
}
