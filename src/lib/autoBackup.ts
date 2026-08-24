import { buildBackup, downloadJson, type BackupPayload } from '@/lib/backup'
import type {
  AppSettings,
  BudgetAccount,
  CategorizationRule,
  Category,
  CategoryBudget,
  DebtPlan,
  FxRate,
  Goal,
  RecurringRule,
  ScheduledTransaction,
  Transaction,
} from '@/types'

const DB_NAME = 'daniel-budget-fs'
const STORE = 'handles'
const HANDLE_KEY = 'daily-backup'

export const DAILY_BACKUP_FILENAME = 'daniel-budget-backup.json'

type FileHandle = FileSystemFileHandle

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE)
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('IndexedDB open failed'))
  })
}

export function supportsFileSystemBackup() {
  return typeof window !== 'undefined' && 'showSaveFilePicker' in window
}

export async function saveBackupFileHandle(handle: FileHandle) {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).put(handle, HANDLE_KEY)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save file handle'))
  })
  db.close()
}

export async function loadBackupFileHandle(): Promise<FileHandle | null> {
  try {
    const db = await openDb()
    const handle = await new Promise<FileHandle | null>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly')
      const req = tx.objectStore(STORE).get(HANDLE_KEY)
      req.onsuccess = () => resolve((req.result as FileHandle | undefined) ?? null)
      req.onerror = () => reject(req.error ?? new Error('Failed to load file handle'))
    })
    db.close()
    return handle
  } catch {
    return null
  }
}

export async function clearBackupFileHandle() {
  try {
    const db = await openDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite')
      tx.objectStore(STORE).delete(HANDLE_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('Failed to clear file handle'))
    })
    db.close()
  } catch {
    // ignore
  }
}

export async function pickDailyBackupFile(): Promise<FileHandle | null> {
  if (!supportsFileSystemBackup()) return null
  const picker = (
    window as unknown as {
      showSaveFilePicker: (opts: unknown) => Promise<FileHandle>
    }
  ).showSaveFilePicker

  const handle = await picker({
    suggestedName: DAILY_BACKUP_FILENAME,
    types: [
      {
        description: 'Daniel budget backup',
        accept: { 'application/json': ['.json'] },
      },
    ],
  })
  await saveBackupFileHandle(handle)
  return handle
}

async function ensureWritePermission(handle: FileHandle): Promise<boolean> {
  const opts = { mode: 'readwrite' as const }
  const withPerm = handle as FileHandle & {
    queryPermission?: (o: { mode: 'readwrite' }) => Promise<PermissionState>
    requestPermission?: (o: { mode: 'readwrite' }) => Promise<PermissionState>
  }
  if (withPerm.queryPermission) {
    let state = await withPerm.queryPermission(opts)
    if (state === 'granted') return true
    if (withPerm.requestPermission) {
      state = await withPerm.requestPermission(opts)
      return state === 'granted'
    }
    return false
  }
  return true
}

export async function writeBackupToHandle(
  handle: FileHandle,
  payload: BackupPayload,
): Promise<boolean> {
  const ok = await ensureWritePermission(handle)
  if (!ok) return false
  const writable = await handle.createWritable()
  await writable.write(JSON.stringify(payload, null, 2))
  await writable.close()
  return true
}

export type AutoBackupResult =
  | { ok: true; mode: 'replace' | 'download'; fileName: string }
  | { ok: false; reason: string }

export async function runDailyAutoBackup(data: {
  accounts: BudgetAccount[]
  categories: Category[]
  transactions: Transaction[]
  budgets: CategoryBudget[]
  recurring: RecurringRule[]
  goals: Goal[]
  fxRates?: FxRate[]
  rules?: CategorizationRule[]
  scheduled?: ScheduledTransaction[]
  debtPlans?: DebtPlan[]
  settings: AppSettings
}): Promise<AutoBackupResult> {
  const payload = buildBackup({
    accounts: data.accounts,
    categories: data.categories,
    transactions: data.transactions,
    budgets: data.budgets,
    recurring: data.recurring,
    goals: data.goals,
    fxRates: data.fxRates ?? [],
    rules: data.rules ?? [],
    scheduled: data.scheduled ?? [],
    debtPlans: data.debtPlans ?? [],
    settings: data.settings,
  })
  const handle = await loadBackupFileHandle()

  if (handle) {
    try {
      const wrote = await writeBackupToHandle(handle, payload)
      if (wrote) {
        return {
          ok: true,
          mode: 'replace',
          fileName: handle.name || DAILY_BACKUP_FILENAME,
        }
      }
    } catch {
      // fall through to download
    }
  }

  downloadJson(DAILY_BACKUP_FILENAME, payload)
  return { ok: true, mode: 'download', fileName: DAILY_BACKUP_FILENAME }
}
