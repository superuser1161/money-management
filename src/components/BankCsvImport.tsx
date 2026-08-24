import { Upload } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import {
  bankPreviewToCsvImport,
  csvImportDupKey,
  guessBankColumnMap,
  mapBankCsvRows,
  mergeCsvImport,
  parseCsvTable,
  type BankAmountMode,
  type BankColumnMap,
} from '@/lib/backup'
import { notifyError, notifySuccess } from '@/lib/notify'
import type {
  BudgetAccount,
  CategorizationRule,
  Category,
  CategoryBudget,
  Goal,
  RecurringRule,
  Transaction,
} from '@/types'
import { SmoothSelect } from './ui/SmoothSelect'

interface BankCsvImportProps {
  accounts: BudgetAccount[]
  categories: Category[]
  transactions: Transaction[]
  budgets: CategoryBudget[]
  recurring: RecurringRule[]
  goals: Goal[]
  rules?: CategorizationRule[]
  defaultAccountId: string
  onReplace: (data: {
    accounts: BudgetAccount[]
    categories: Category[]
    transactions: Transaction[]
    budgets: CategoryBudget[]
    recurring: RecurringRule[]
    goals: Goal[]
  }) => void
}

export function BankCsvImport({
  accounts,
  categories,
  transactions,
  budgets,
  recurring,
  goals,
  rules = [],
  defaultAccountId,
  onReplace,
}: BankCsvImportProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [headers, setHeaders] = useState<string[]>([])
  const [rows, setRows] = useState<string[][]>([])
  const [map, setMap] = useState<BankColumnMap | null>(null)
  const [accountId, setAccountId] = useState(defaultAccountId || accounts[0]?.id || '')
  const [categoryId, setCategoryId] = useState(
    () =>
      categories.find((c) => c.type === 'expense' && !c.parentId)?.id ??
      categories.find((c) => c.type === 'expense')?.id ??
      '',
  )
  const [skipDuplicates, setSkipDuplicates] = useState(true)

  const expenseCategories = useMemo(
    () =>
      categories
        .filter((c) => c.type === 'expense')
        .map((c) => ({ value: c.id, label: c.name })),
    [categories],
  )

  const mappedRows = useMemo(() => {
    if (!map || headers.length === 0) return []
    return mapBankCsvRows(headers, rows, map)
  }, [headers, rows, map])

  const preview = mappedRows.slice(0, 8)
  const previewCount = mappedRows.length

  const likelyDuplicates = useMemo(() => {
    if (!skipDuplicates || !accountId || mappedRows.length === 0) return 0
    const seen = new Set(
      transactions
        .filter((tx) => tx.accountId === accountId)
        .map((tx) =>
          csvImportDupKey({
            accountId: tx.accountId,
            date: tx.date,
            type: tx.type,
            amount: tx.amount,
            note: tx.note,
            payee: tx.payee,
            transferAccountId: tx.transferAccountId,
          }),
        ),
    )
    let dupes = 0
    const batch = new Set<string>()
    for (const row of mappedRows) {
      const key = csvImportDupKey({
        accountId,
        date: row.date,
        type: row.type,
        amount: row.amount,
        note: row.note,
        payee: row.note,
      })
      if (seen.has(key) || batch.has(key)) {
        dupes++
        continue
      }
      batch.add(key)
    }
    return dupes
  }, [skipDuplicates, accountId, mappedRows, transactions])

  async function handleFile(file: File) {
    try {
      const text = await file.text()
      const table = parseCsvTable(text)
      setHeaders(table.headers)
      setRows(table.rows)
      setMap(guessBankColumnMap(table.headers))
    } catch (err) {
      notifyError(
        'Could not read CSV',
        err instanceof Error ? err.message : 'Invalid file',
      )
    }
  }

  function patchMap(patch: Partial<BankColumnMap>) {
    setMap((prev) => (prev ? { ...prev, ...patch } : prev))
  }

  function setAmountMode(mode: BankAmountMode) {
    setMap((prev) => {
      if (!prev) return prev
      if (mode === 'debit_credit') {
        return {
          ...prev,
          amountMode: mode,
          debit: prev.debit >= 0 ? prev.debit : 0,
          credit: prev.credit >= 0 ? prev.credit : Math.min(1, headers.length - 1),
          amount: -1,
        }
      }
      return {
        ...prev,
        amountMode: mode,
        amount: prev.amount >= 0 ? prev.amount : 0,
        debit: -1,
        credit: -1,
      }
    })
  }

  function confirmImport() {
    if (!map) return
    const account = accounts.find((a) => a.id === accountId)
    const category = categories.find((c) => c.id === categoryId)
    if (!account || !category) {
      notifyError('Pick account and category')
      return
    }
    const mapped = mapBankCsvRows(headers, rows, map)
    if (mapped.length === 0) {
      notifyError('No valid rows', 'Check date/amount column mapping.')
      return
    }
    const imported = bankPreviewToCsvImport(mapped, account.name, category.name)
    const baseTx = skipDuplicates ? transactions : []
    const merged = mergeCsvImport(
      { accounts, categories, transactions: baseTx },
      imported,
      rules,
    )
    onReplace({
      accounts: merged.accounts,
      categories: merged.categories,
      transactions: skipDuplicates
        ? merged.transactions
        : [...merged.transactions.slice(0, merged.added), ...transactions],
      budgets,
      recurring,
      goals,
    })
    const skipMsg =
      skipDuplicates && merged.skippedDuplicates > 0
        ? ` · skipped ${merged.skippedDuplicates} duplicate${merged.skippedDuplicates === 1 ? '' : 's'}`
        : ''
    notifySuccess(`Imported ${merged.added} bank rows${skipMsg}`)
    setHeaders([])
    setRows([])
    setMap(null)
  }

  const colOptions = [
    { value: '-1', label: '— None —' },
    ...headers.map((h, i) => ({ value: String(i), label: h || `Column ${i + 1}` })),
  ]

  return (
    <div className="bank-csv-import">
      <p className="more-copy">
        Import a bank statement CSV by mapping columns. Amounts can be signed
        (negative = expense) or separate debit/credit columns.
      </p>
      <button
        type="button"
        className="secondary-btn"
        onClick={() => fileRef.current?.click()}
      >
        <Upload size={16} strokeWidth={2} aria-hidden />
        Choose bank CSV
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="text/csv,.csv"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) void handleFile(file)
          e.target.value = ''
        }}
      />

      {map && headers.length > 0 && (
        <div className="bank-csv-mapper">
          <div className="form-grid">
            <label className="full">
              <span>Date column</span>
              <SmoothSelect
                value={String(map.date)}
                onChange={(v) => patchMap({ date: Number(v) })}
                options={colOptions.filter((o) => o.value !== '-1')}
              />
            </label>
            <label className="full">
              <span>Note / description</span>
              <SmoothSelect
                value={String(map.note)}
                onChange={(v) => patchMap({ note: Number(v) })}
                options={colOptions}
              />
            </label>
            <label className="full">
              <span>Amount mode</span>
              <SmoothSelect
                value={map.amountMode}
                onChange={(v) => setAmountMode(v as BankAmountMode)}
                options={[
                  { value: 'signed', label: 'Single amount (signed)' },
                  { value: 'debit_credit', label: 'Debit + credit columns' },
                ]}
              />
            </label>
            {map.amountMode === 'signed' ? (
              <label className="full">
                <span>Amount column</span>
                <SmoothSelect
                  value={String(map.amount)}
                  onChange={(v) => patchMap({ amount: Number(v) })}
                  options={colOptions.filter((o) => o.value !== '-1')}
                />
              </label>
            ) : (
              <>
                <label>
                  <span>Debit (out)</span>
                  <SmoothSelect
                    value={String(map.debit)}
                    onChange={(v) => patchMap({ debit: Number(v) })}
                    options={colOptions.filter((o) => o.value !== '-1')}
                  />
                </label>
                <label>
                  <span>Credit (in)</span>
                  <SmoothSelect
                    value={String(map.credit)}
                    onChange={(v) => patchMap({ credit: Number(v) })}
                    options={colOptions.filter((o) => o.value !== '-1')}
                  />
                </label>
              </>
            )}
            <label className="full">
              <span>Target account</span>
              <SmoothSelect
                value={accountId}
                onChange={setAccountId}
                options={accounts.map((a) => ({ value: a.id, label: a.name }))}
              />
            </label>
            <label className="full">
              <span>Default category</span>
              <SmoothSelect
                value={categoryId}
                onChange={setCategoryId}
                options={expenseCategories}
              />
            </label>
            <label className="full feature-check">
              <input
                type="checkbox"
                checked={skipDuplicates}
                onChange={(e) => setSkipDuplicates(e.target.checked)}
              />
              <span>Skip duplicates (same date, amount, description)</span>
            </label>
          </div>

          <p className="accounts-meta">
            Preview {preview.length} of {previewCount} mapped rows
            {skipDuplicates && likelyDuplicates > 0
              ? ` · ~${likelyDuplicates} look like duplicates`
              : ''}
          </p>
          {preview.length > 0 && (
            <ul className="bank-csv-preview">
              {preview.map((row, i) => (
                <li key={`${row.date}-${i}`}>
                  <span>{row.date}</span>
                  <span className={row.type}>{row.type}</span>
                  <span>{row.amount.toLocaleString('en-US')}</span>
                  <span className="tx-note">{row.note || '—'}</span>
                </li>
              ))}
            </ul>
          )}

          <button
            type="button"
            className="primary-btn"
            disabled={previewCount === 0}
            onClick={confirmImport}
          >
            Import {previewCount} rows
          </button>
        </div>
      )}
    </div>
  )
}
