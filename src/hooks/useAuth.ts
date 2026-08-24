import { useCallback, useEffect, useState } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { getSupabase, isCloudConfigured } from '@/lib/supabase'

export type AuthStatus = 'loading' | 'ready'

function authRedirectUrl() {
  return `${window.location.origin}/`
}

export function useAuth() {
  const configured = isCloudConfigured()
  const [status, setStatus] = useState<AuthStatus>(
    configured ? 'loading' : 'ready',
  )
  const [session, setSession] = useState<Session | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [passwordRecovery, setPasswordRecovery] = useState(false)

  useEffect(() => {
    if (!configured) {
      setStatus('ready')
      setSession(null)
      setPasswordRecovery(false)
      return
    }

    const supabase = getSupabase()
    if (!supabase) {
      setStatus('ready')
      return
    }

    let cancelled = false

    void supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return
      setSession(data.session)
      setStatus('ready')
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next)
      setStatus('ready')
      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecovery(true)
      }
    })

    return () => {
      cancelled = true
      subscription.unsubscribe()
    }
  }, [configured])

  const signIn = useCallback(async (email: string, password: string) => {
    const supabase = getSupabase()
    if (!supabase) throw new Error('Cloud sync is not configured')
    setError(null)
    const { error: err } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    if (err) {
      setError(err.message)
      throw err
    }
  }, [])

  const signUp = useCallback(async (email: string, password: string) => {
    const supabase = getSupabase()
    if (!supabase) throw new Error('Cloud sync is not configured')
    setError(null)
    const { data, error: err } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    })
    if (err) {
      setError(err.message)
      throw err
    }
    /** When Confirm email is on, session is null until the user clicks the link. */
    return { needsEmailConfirmation: !data.session }
  }, [])

  const resetPassword = useCallback(async (email: string) => {
    const supabase = getSupabase()
    if (!supabase) throw new Error('Cloud sync is not configured')
    setError(null)
    const { error: err } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      { redirectTo: authRedirectUrl() },
    )
    if (err) {
      setError(err.message)
      throw err
    }
  }, [])

  const updatePassword = useCallback(async (password: string) => {
    const supabase = getSupabase()
    if (!supabase) throw new Error('Cloud sync is not configured')
    setError(null)
    const { error: err } = await supabase.auth.updateUser({ password })
    if (err) {
      setError(err.message)
      throw err
    }
    setPasswordRecovery(false)
  }, [])

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      const supabase = getSupabase()
      if (!supabase) throw new Error('Cloud sync is not configured')
      setError(null)

      const email = (await supabase.auth.getUser()).data.user?.email
      if (!email) {
        const message = 'No signed-in account found'
        setError(message)
        throw new Error(message)
      }

      const { error: reauthError } = await supabase.auth.signInWithPassword({
        email,
        password: currentPassword,
      })
      if (reauthError) {
        setError(reauthError.message)
        throw reauthError
      }

      const { error: err } = await supabase.auth.updateUser({
        password: newPassword,
      })
      if (err) {
        setError(err.message)
        throw err
      }
    },
    [],
  )

  const signOut = useCallback(async () => {
    const supabase = getSupabase()
    if (!supabase) return
    setError(null)
    setPasswordRecovery(false)
    const { error: err } = await supabase.auth.signOut()
    if (err) {
      setError(err.message)
      throw err
    }
  }, [])

  const clearPasswordRecovery = useCallback(() => {
    setPasswordRecovery(false)
  }, [])

  const user: User | null = session?.user ?? null

  return {
    configured,
    status,
    session,
    user,
    error,
    setError,
    passwordRecovery,
    clearPasswordRecovery,
    signIn,
    signUp,
    signOut,
    resetPassword,
    updatePassword,
    changePassword,
  }
}
