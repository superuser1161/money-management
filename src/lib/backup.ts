import {
  ACCOUNT_COLORS,
  createCategory,
  createDefaultAccount,
  type AppSettings,
  type BudgetAccount,
  type CategorizationRule,
  type Category,
  type CategoryBudget,
  type DebtPlan,
  type FxRate,
  type Goal,
  type RecurringRule,
  type ScheduledTransaction,
  type Transaction,
} from '@/types'
import { formatCategoryLabel } from './categories'
import { createId } from './id'
import { matchCategorizationRule } from './rules'

export interface BackupPayload {
  version: 2
  exportedAt: string
  accounts: BudgetAccount[]
  categories: Category[]
  transactions: Transaction[]
  budgets: CategoryBudget[]
  recurring: RecurringRule[]
  goals: Goal[]
  fxRates: FxRate[]
  rules: CategorizationRule[]
  scheduled: ScheduledTransaction[]
  debtPlans: DebtPlan[]
  settings: AppSettings
}

export function buildBackup(
  data: Omit<BackupPayload, 'version' | 'exportedAt'>,
): BackupPayload {
  return {
    version: 2,
    exportedAt: new Date().toISOString(),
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
  }
}

export function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function transactionsToCsv(
  transactions: Transaction[],
  accounts: BudgetAccount[],
  categories: Category[],
) {
  const accountName = (id: string) =>
    accounts.find((a) => a.id === id)?.name ?? id
  const categoryName = (id: string) =>
    id ? formatCategoryLabel(categories, id) : 'Transfer'

  const header = [
    'date',
    'type',
    'amount',
    'account',
    'transferAccount',
    'category',
    'payee',
    'note',
    'tags',
    'splits',
  ]
  const rows = transactions.map((tx) =>
    [
      tx.date,
      tx.type,
      String(tx.amount),
      accountName(tx.accountId),
      tx.transferAccountId ? accountName(tx.transferAccountId) : '',
      tx.type === 'transfer' || tx.type === 'adjustment'
        ? ''
        : categoryName(tx.categoryId),
      `"${(tx.payee || '').replace(/"/g, '""')}"`,
      `"${(tx.note || '').replace(/"/g, '""')}"`,
      `"${(tx.tags ?? []).join(';').replace(/"/g, '""')}"`,
      `"${tx.splits ? JSON.stringify(tx.splits).replace(/"/g, '""') : ''}"`,
    ].join(','),
  )
  return [header.join(','), ...rows].join('\n')
}

export function downloadText(filename: string, text: string, mime: string) {
  const blob = new Blob([text], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function parseBackupJson(raw: string): BackupPayload {
  const parsed = JSON.parse(raw) as {
    version?: number
    exportedAt?: string
    accounts?: BudgetAccount[]
    categories?: Category[]
    transactions?: Transaction[]
    budgets?: CategoryBudget[]
    recurring?: RecurringRule[]
    goals?: Goal[]
    fxRates?: FxRate[]
    rules?: CategorizationRule[]
    scheduled?: ScheduledTransaction[]
    debtPlans?: DebtPlan[]
    settings?: AppSettings
  }
  if (!parsed || (parsed.version !== 1 && parsed.version !== 2)) {
    throw new Error('Unsupported backup format')
  }
  if (!Array.isArray(parsed.accounts) || !Array.isArray(parsed.transactions)) {
    throw new Error('Invalid backup contents')
  }
  return {
    version: 2,
    exportedAt: parsed.exportedAt || new Date().toISOString(),
    accounts: parsed.accounts,
    categories: parsed.categories ?? [],
    transactions: parsed.transactions,
    budgets: parsed.budgets ?? [],
    recurring: parsed.recurring ?? [],
    goals: parsed.goals ?? [],
    fxRates: parsed.fxRates ?? [],
    rules: parsed.rules ?? [],
    scheduled: parsed.scheduled ?? [],
    debtPlans: parsed.debtPlans ?? [],
    settings: parsed.settings as AppSettings,
  }
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = []
  let cur = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"'
        i++
      } else if (ch === '"') {
        inQuotes = false
      } else {
        cur += ch
      }
      continue
    }
    if (ch === '"') {
      inQuotes = true
      continue
    }
    if (ch === ',') {
      cells.push(cur)
      cur = ''
      continue
    }
    cur += ch
  }
  cells.push(cur)
  return cells
}

export interface CsvImportResult {
  transactions: Array<{
    date: string
    type: Transaction['type']
    amount: number
    accountName: string
    transferAccountName?: string
    categoryName?: string
    payee?: string
    note: string
    tags?: string[]
  }>
}

/** Parse Daniel CSV export (or compatible date/type/amount/account/category/note). */
export function parseTransactionsCsv(raw: string): CsvImportResult {
  const lines = raw
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
  if (lines.length < 2) throw new Error('CSV has no data rows')

  const header = splitCsvLine(lines[0]).map((h) => h.trim().toLowerCase())
  const idx = (name: string) => header.indexOf(name)

  const dateI = idx('date')
  const typeI = idx('type')
  const amountI = idx('amount')
  const accountI = idx('account')
  const transferI = idx('transferaccount')
  const categoryI = idx('category')
  const payeeI = idx('payee')
  const noteI = idx('note')
  const tagsI = idx('tags')

  if (dateI < 0 || typeI < 0 || amountI < 0 || accountI < 0) {
    throw new Error('CSV needs date, type, amount, and account columns')
  }

  const transactions: CsvImportResult['transactions'] = []
  for (const line of lines.slice(1)) {
    const cells = splitCsvLine(line)
    const date = (cells[dateI] ?? '').trim()
    const type = (cells[typeI] ?? '').trim() as Transaction['type']
    const amount = Number(cells[amountI])
    const accountName = (cells[accountI] ?? '').trim()
    if (!date || !accountName || !Number.isFinite(amount) || amount <= 0) continue
    if (
      type !== 'income' &&
      type !== 'expense' &&
      type !== 'transfer' &&
      type !== 'adjustment'
    ) {
      continue
    }
    const tagsRaw = tagsI >= 0 ? (cells[tagsI] ?? '').trim() : ''
    const tags = tagsRaw
      ? tagsRaw
          .split(/[;|]/)
          .map((t) => t.trim().replace(/^#/, ''))
          .filter(Boolean)
      : undefined
    transactions.push({
      date,
      type,
      amount,
      accountName,
      transferAccountName: transferI >= 0 ? (cells[transferI] ?? '').trim() : '',
      categoryName: categoryI >= 0 ? (cells[categoryI] ?? '').trim() : '',
      payee: payeeI >= 0 ? (cells[payeeI] ?? '').trim() : '',
      note: noteI >= 0 ? (cells[noteI] ?? '').trim() : '',
      tags,
    })
  }

  if (transactions.length === 0) throw new Error('No valid rows found in CSV')
  return { transactions }
}

function normalizeDupKeyPart(value: string | undefined) {
  return (value ?? '').trim().toLowerCase().replace(/\s+/g, ' ')
}

/** Fingerprint for duplicate detection during CSV import. */
export function csvImportDupKey(input: {
  accountId: string
  date: string
  type: string
  amount: number
  note?: string
  payee?: string
  transferAccountId?: string
}) {
  const amount = Math.round(input.amount * 100) / 100
  return [
    input.accountId,
    input.date,
    input.type,
    String(amount),
    normalizeDupKeyPart(input.payee) || normalizeDupKeyPart(input.note),
    input.transferAccountId ?? '',
  ].join('|')
}

/** Merge CSV rows into existing budget data (append transactions; create missing accounts/categories). */
export function mergeCsvImport(
  existing: {
    accounts: BudgetAccount[]
    categories: Category[]
    transactions: Transaction[]
  },
  imported: CsvImportResult,
  rules: CategorizationRule[] = [],
): {
  accounts: BudgetAccount[]
  categories: Category[]
  transactions: Transaction[]
  added: number
  skippedDuplicates: number
} {
  const accounts = [...existing.accounts]
  const categories = [...existing.categories]
  const transactions = [...existing.transactions]

  const seen = new Set(
    transactions.map((tx) =>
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

  function findOrCreateAccount(name: string): string {
    const existingAcc = accounts.find(
      (a) => a.name.toLowerCase() === name.toLowerCase(),
    )
    if (existingAcc) return existingAcc.id
    const account =
      accounts.length === 0
        ? { ...createDefaultAccount(), name }
        : {
            id: createId(),
            name,
            color: ACCOUNT_COLORS[accounts.length % ACCOUNT_COLORS.length],
            openingBalance: 0,
            kind: 'cash' as const,
            currency: 'MMK',
            createdAt: new Date().toISOString(),
          }
    accounts.push(account)
    return account.id
  }

  function findOrCreateCategory(
    name: string | undefined,
    type: 'income' | 'expense',
  ): string {
    const label = (name || 'Other').trim() || 'Other'
    const found = categories.find(
      (c) =>
        c.type === type &&
        !c.parentId &&
        c.name.toLowerCase() === label.toLowerCase(),
    )
    if (found) return found.id
    const created = createCategory({ name: label, type })
    categories.push(created)
    return created.id
  }

  let added = 0
  let skippedDuplicates = 0
  for (const row of imported.transactions) {
    const accountId = findOrCreateAccount(row.accountName)
    if (row.type === 'transfer') {
      if (!row.transferAccountName) continue
      const transferAccountId = findOrCreateAccount(row.transferAccountName)
      const key = csvImportDupKey({
        accountId,
        date: row.date,
        type: 'transfer',
        amount: row.amount,
        note: row.note,
        payee: row.payee,
        transferAccountId,
      })
      if (seen.has(key)) {
        skippedDuplicates++
        continue
      }
      seen.add(key)
      transactions.unshift({
        id: createId(),
        accountId,
        transferAccountId,
        categoryId: '',
        type: 'transfer',
        amount: row.amount,
        note: row.note,
        payee: row.payee || undefined,
        date: row.date,
        tags: row.tags?.length ? row.tags : undefined,
      })
      added++
      continue
    }
    if (row.type === 'adjustment') {
      const key = csvImportDupKey({
        accountId,
        date: row.date,
        type: 'adjustment',
        amount: row.amount,
        note: row.note,
        payee: row.payee,
      })
      if (seen.has(key)) {
        skippedDuplicates++
        continue
      }
      seen.add(key)
      transactions.unshift({
        id: createId(),
        accountId,
        categoryId: '',
        type: 'adjustment',
        adjustmentDirection: 'increase',
        amount: row.amount,
        note: row.note,
        payee: row.payee || undefined,
        date: row.date,
        tags: row.tags?.length ? row.tags : undefined,
      })
      added++
      continue
    }

    // Apply categorization rules — bank CSVs often put merchant text in note.
    let categoryName = row.categoryName
    let payee = row.payee
    const matched = matchCategorizationRule(rules, {
      payee: payee || row.note,
      note: row.note,
      tags: row.tags,
    })
    if (matched) {
      const cat = categories.find((c) => c.id === matched.categoryId)
      if (cat) categoryName = cat.name
      if (matched.payeeNormalize) payee = matched.payeeNormalize
      else if (!payee && row.note.trim()) payee = row.note.trim()
    }

    const key = csvImportDupKey({
      accountId,
      date: row.date,
      type: row.type,
      amount: row.amount,
      note: row.note,
      payee,
    })
    if (seen.has(key)) {
      skippedDuplicates++
      continue
    }
    seen.add(key)

    const categoryId = findOrCreateCategory(
      categoryName,
      row.type === 'income' ? 'income' : 'expense',
    )
    transactions.unshift({
      id: createId(),
      accountId,
      categoryId,
      type: row.type,
      amount: row.amount,
      note: row.note,
      payee: payee || undefined,
      date: row.date,
      tags: row.tags?.length ? row.tags : undefined,
    })
    added++
  }

  return { accounts, categories, transactions, added, skippedDuplicates }
}

export function parseCsvTable(raw: string): { headers: string[]; rows: string[][] } {
  const lines = raw
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
  if (lines.length < 2) throw new Error('CSV has no data rows')
  const headers = splitCsvLine(lines[0]).map((h) => h.trim())
  const rows = lines.slice(1).map((line) => splitCsvLine(line))
  return { headers, rows }
}

export type BankAmountMode = 'signed' | 'debit_credit'

export interface BankColumnMap {
  date: number
  amount: number
  debit: number
  credit: number
  note: number
  amountMode: BankAmountMode
}

export interface BankCsvPreviewRow {
  date: string
  type: 'income' | 'expense'
  amount: number
  note: string
}

function normalizeBankDate(raw: string): string | null {
  const v = raw.trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v
  const slash = v.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/)
  if (slash) {
    let y = Number(slash[3])
    if (y < 100) y += 2000
    const a = Number(slash[1])
    const b = Number(slash[2])
    let day: number
    let month: number
    if (a > 12) {
      day = a
      month = b
    } else if (b > 12) {
      month = a
      day = b
    } else {
      day = a
      month = b
    }
    if (month < 1 || month > 12 || day < 1 || day > 31) return null
    return `${y}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  }
  const parsed = Date.parse(v)
  if (!Number.isFinite(parsed)) return null
  const dt = new Date(parsed)
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
}

function parseAmountCell(raw: string): number {
  const cleaned = raw.replace(/[^0-9.\-]/g, '').trim()
  if (!cleaned) return NaN
  return Number(cleaned)
}

export function mapBankCsvRows(
  headers: string[],
  rows: string[][],
  map: BankColumnMap,
): BankCsvPreviewRow[] {
  void headers
  const out: BankCsvPreviewRow[] = []
  for (const cells of rows) {
    const date = normalizeBankDate(cells[map.date] ?? '')
    if (!date) continue
    const note =
      map.note >= 0 ? (cells[map.note] ?? '').trim() : ''

    let amount = 0
    let type: 'income' | 'expense' = 'expense'

    if (map.amountMode === 'debit_credit') {
      const debit = map.debit >= 0 ? Math.abs(parseAmountCell(cells[map.debit] ?? '')) : 0
      const credit = map.credit >= 0 ? Math.abs(parseAmountCell(cells[map.credit] ?? '')) : 0
      if (credit > 0 && !(debit > 0)) {
        amount = credit
        type = 'income'
      } else if (debit > 0) {
        amount = debit
        type = 'expense'
      } else {
        continue
      }
    } else {
      const signed = parseAmountCell(cells[map.amount] ?? '')
      if (!Number.isFinite(signed) || signed === 0) continue
      amount = Math.abs(signed)
      type = signed < 0 ? 'expense' : 'income'
    }

    if (!(amount > 0)) continue
    out.push({ date, type, amount, note })
  }
  return out
}

export function bankPreviewToCsvImport(
  rows: BankCsvPreviewRow[],
  accountName: string,
  categoryName: string,
): CsvImportResult {
  return {
    transactions: rows.map((row) => ({
      date: row.date,
      type: row.type,
      amount: row.amount,
      accountName,
      categoryName,
      note: row.note,
    })),
  }
}

export function guessBankColumnMap(headers: string[]): BankColumnMap {
  const lower = headers.map((h) => h.toLowerCase())
  const find = (...names: string[]) =>
    lower.findIndex((h) => names.some((n) => h.includes(n)))

  const date = find('date', 'posted', 'transaction date', 'value date')
  const note = find('description', 'narration', 'memo', 'particulars', 'details', 'note')
  const debit = find('debit', 'withdrawal', 'money out')
  const credit = find('credit', 'deposit', 'money in')
  const amount = find('amount', 'value', 'transaction amount')

  if (debit >= 0 && credit >= 0) {
    return {
      date: Math.max(0, date),
      amount: -1,
      debit,
      credit,
      note: note >= 0 ? note : -1,
      amountMode: 'debit_credit',
    }
  }

  return {
    date: Math.max(0, date),
    amount: Math.max(0, amount),
    debit: -1,
    credit: -1,
    note: note >= 0 ? note : -1,
    amountMode: 'signed',
  }
}
