import { Download, FolderOpen, RefreshCw, Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import {
  clearBackupFileHandle,
  DAILY_BACKUP_FILENAME,
  loadBackupFileHandle,
  pickDailyBackupFile,
  runDailyAutoBackup,
  supportsFileSystemBackup,
} from '@/lib/autoBackup'
import {
  buildBackup,
  downloadJson,
  downloadText,
  mergeCsvImport,
  parseBackupJson,
  parseTransactionsCsv,
  transactionsToCsv,
} from '@/lib/backup'
import { notifyConfirm, notifyError, notifySuccess } from '@/lib/notify'
import { isColorPalette } from '@/lib/themes'
import type {
  AppSettings,
  BudgetAccount,
  CategorizationRule,
  Category,
  CategoryBudget,
  FxRate,
  Goal,
  RecurringRule,
  DebtPlan,
  ScheduledTransaction,
  Transaction,
} from '@/types'
import { BankCsvImport } from './BankCsvImport'

interface BackupPanelProps {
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
  embedded?: boolean
  onPatchSettings: (patch: Partial<AppSettings>) => void
  onReplace: (data: {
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
    settings?: Partial<AppSettings>
  }) => void
}

export function BackupPanel({
  accounts,
  categories,
  transactions,
  budgets,
  recurring,
  goals,
  fxRates = [],
  rules = [],
  scheduled = [],
  debtPlans = [],
  settings,
  embedded = false,
  onPatchSettings,
  onReplace,
}: BackupPanelProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const csvRef = useRef<HTMLInputElement>(null)
  const [fsSupported] = useState(() => supportsFileSystemBackup())
  const [hasHandle, setHasHandle] = useState(Boolean(settings.autoBackupFileName))

  useEffect(() => {
    void loadBackupFileHandle().then((h) => {
      setHasHandle(Boolean(h))
      if (h && !settings.autoBackupFileName) {
        onPatchSettings({ autoBackupFileName: h.name || DAILY_BACKUP_FILENAME })
      }
    })
    // Sync handle once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function backupData() {
    return {
      accounts,
      categories,
      transactions,
      budgets,
      recurring,
      goals,
      fxRates,
      rules,
      scheduled,
      debtPlans,
      settings,
    }
  }

  function exportJson() {
    downloadJson(
      `daniel-budget-${settings.monthKey}.json`,
      buildBackup(backupData()),
    )
    notifySuccess('JSON backup downloaded')
  }

  function exportCsv() {
    const csv = transactionsToCsv(transactions, accounts, categories)
    downloadText(`daniel-transactions-${settings.monthKey}.csv`, csv, 'text/csv')
    notifySuccess('CSV exported')
  }

  async function handlePickReplaceFile() {
    try {
      const handle = await pickDailyBackupFile()
      if (!handle) {
        notifyError(
          'Not supported here',
          'Use Chrome/Edge, or daily backup will download instead.',
        )
        return
      }
      // Write once immediately so the file exists
      const result = await runDailyAutoBackup(backupData())
      onPatchSettings({
        autoBackupFileName: handle.name || DAILY_BACKUP_FILENAME,
        lastAutoBackupDate: new Date().toISOString().slice(0, 10),
        dailyAutoBackup: true,
      })
      setHasHandle(true)
      notifySuccess(
        result.ok && result.mode === 'replace'
          ? 'Replace file ready'
          : 'Backup downloaded',
        handle.name || DAILY_BACKUP_FILENAME,
      )
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      notifyError('Could not choose backup file')
    }
  }

  async function handleClearReplaceFile() {
    notifyConfirm({
      title: 'Clear replace file?',
      description: 'Daily backup will download a new file instead of replacing the chosen one.',
      confirmLabel: 'Clear',
      danger: true,
      onConfirm: () => {
        void (async () => {
          await clearBackupFileHandle()
          onPatchSettings({ autoBackupFileName: null })
          setHasHandle(false)
          notifySuccess('Replace file cleared', 'Daily backup will download instead.')
        })()
      },
    })
  }

  async function handleRunNow() {
    const result = await runDailyAutoBackup(backupData())
    if (!result.ok) {
      notifyError('Backup failed', result.reason)
      return
    }
    onPatchSettings({
      lastAutoBackupDate: new Date().toISOString().slice(0, 10),
    })
    notifySuccess(
      result.mode === 'replace' ? 'Backup file replaced' : 'Backup downloaded',
      result.fileName,
    )
  }

  async function handleImport(file: File) {
    try {
      const text = await file.text()
      const parsed = parseBackupJson(text)
      notifyConfirm({
        title: 'Replace all local data?',
        description:
          'Import overwrites accounts, categories, transactions, budgets, recurring, and goals.',
        confirmLabel: 'Replace',
        danger: true,
        onConfirm: () => {
          onReplace({
            accounts: parsed.accounts,
            categories: parsed.categories,
            transactions: parsed.transactions,
            budgets: parsed.budgets ?? [],
            recurring: parsed.recurring ?? [],
            goals: parsed.goals ?? [],
            fxRates: parsed.fxRates ?? [],
            rules: parsed.rules ?? [],
            scheduled: parsed.scheduled ?? [],
            debtPlans: parsed.debtPlans ?? [],
            settings: {
              theme: parsed.settings?.theme,
              ...(isColorPalette(parsed.settings?.palette)
                ? { palette: parsed.settings.palette }
                : {}),
              balancesHidden: parsed.settings?.balancesHidden,
              monthKey: parsed.settings?.monthKey,
              baseCurrency: parsed.settings?.baseCurrency,
              budgetPeriod: parsed.settings?.budgetPeriod,
              periodAnchor: parsed.settings?.periodAnchor,
            },
          })
          notifySuccess('Backup restored')
        },
      })
    } catch {
      notifyError('Import failed', 'Use a valid Daniel backup JSON file.')
    }
  }

  async function handleCsvImport(file: File) {
    try {
      const text = await file.text()
      const parsed = parseTransactionsCsv(text)
      notifyConfirm({
        title: `Import ${parsed.transactions.length} rows?`,
        description:
          'CSV rows are appended. Matching account/category names are reused; missing ones are created.',
        confirmLabel: 'Import',
        onConfirm: () => {
          const merged = mergeCsvImport(
            { accounts, categories, transactions },
            parsed,
            rules,
          )
          onReplace({
            accounts: merged.accounts,
            categories: merged.categories,
            transactions: merged.transactions,
            budgets,
            recurring,
            goals,
            fxRates,
            rules,
            scheduled,
            debtPlans,
          })
          const skipMsg =
            merged.skippedDuplicates > 0
              ? ` · skipped ${merged.skippedDuplicates} duplicate${merged.skippedDuplicates === 1 ? '' : 's'}`
              : ''
          notifySuccess(`Imported ${merged.added} transactions${skipMsg}`)
        },
      })
    } catch (err) {
      notifyError(
        'CSV import failed',
        err instanceof Error ? err.message : 'Check the file format.',
      )
    }
  }

  return (
    <section className={`accounts-panel${embedded ? ' settings-embedded-panel' : ''}`}>
      {!embedded && (
        <div className="list-head">
          <h2 className="section-title-with-icon">
            <Download size={18} strokeWidth={2} aria-hidden />
            Backup
          </h2>
        </div>
      )}
      <p className="more-copy">
        Daily auto-backup runs the first time you open the app each day. Prefer a
        replace file on Chrome/Android; otherwise it downloads{' '}
        <code>{DAILY_BACKUP_FILENAME}</code>.
      </p>

      <button
        type="button"
        className="privacy-toggle-row"
        onClick={() =>
          onPatchSettings({ dailyAutoBackup: !settings.dailyAutoBackup })
        }
      >
        <span>
          <RefreshCw size={16} aria-hidden />
          Daily auto-backup
        </span>
        <span className="accounts-meta">
          {settings.dailyAutoBackup ? 'On' : 'Off'}
        </span>
      </button>

      {settings.lastAutoBackupDate && (
        <p className="more-copy">
          Last auto-backup: {settings.lastAutoBackupDate}
          {settings.autoBackupFileName
            ? ` · ${settings.autoBackupFileName}`
            : ''}
        </p>
      )}

      <div className="more-actions">
        {fsSupported && (
          <>
            <button
              type="button"
              className="secondary-btn"
              onClick={() => void handlePickReplaceFile()}
            >
              <FolderOpen size={16} strokeWidth={2} aria-hidden />
              {hasHandle || settings.autoBackupFileName
                ? 'Change replace file'
                : 'Choose replace file'}
            </button>
            {(hasHandle || settings.autoBackupFileName) && (
              <button
                type="button"
                className="secondary-btn"
                onClick={() => void handleClearReplaceFile()}
              >
                Clear replace file
              </button>
            )}
          </>
        )}

        <button
          type="button"
          className="secondary-btn"
          onClick={() => void handleRunNow()}
        >
          <RefreshCw size={16} strokeWidth={2} aria-hidden />
          Backup now
        </button>

        <button type="button" className="primary-btn" onClick={exportJson}>
          <Download size={16} strokeWidth={2} aria-hidden />
          Export JSON
        </button>
        <button type="button" className="secondary-btn" onClick={exportCsv}>
          Export CSV
        </button>
        <button
          type="button"
          className="secondary-btn"
          onClick={() => fileRef.current?.click()}
        >
          <Upload size={16} strokeWidth={2} aria-hidden />
          Import JSON
        </button>
        <button
          type="button"
          className="secondary-btn"
          onClick={() => csvRef.current?.click()}
        >
          <Upload size={16} strokeWidth={2} aria-hidden />
          Import CSV
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void handleImport(file)
            e.target.value = ''
          }}
        />
        <input
          ref={csvRef}
          type="file"
          accept="text/csv,.csv"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void handleCsvImport(file)
            e.target.value = ''
          }}
        />
      </div>

      <div className="list-head" style={{ marginTop: '1rem' }}>
        <h3>Bank CSV import</h3>
      </div>
      <BankCsvImport
        accounts={accounts}
        categories={categories}
        transactions={transactions}
        budgets={budgets}
        recurring={recurring}
        goals={goals}
        rules={rules}
        defaultAccountId={
          settings.lastAccountId &&
          accounts.some((a) => a.id === settings.lastAccountId)
            ? settings.lastAccountId
            : accounts[0]?.id || ''
        }
        onReplace={(data) => onReplace(data)}
      />
    </section>
  )
}
