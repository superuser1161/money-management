import type { CategoryIcon } from './lib/categoryIcons'
import { suggestCategoryIcon } from './lib/categoryIcons'
import { createId } from './lib/id'

export type EntryType = 'income' | 'expense'
export type TransactionType = EntryType | 'transfer' | 'adjustment'
export type AdjustmentDirection = 'increase' | 'decrease'
export type ThemeMode = 'light' | 'dark' | 'system'
export type ColorPalette =
  | 'crimson'
  | 'ocean'
  | 'forest'
  | 'amber'
  | 'slate'
  | 'rose'
  | 'violet'
  | 'teal'
  | 'coral'
  | 'indigo'
  | 'fuchsia'
  | 'sky'
export type AccountFilter = string | 'all'
export type AccountKind = 'cash' | 'credit' | 'loan' | 'asset'
export type BudgetPeriod = 'monthly' | 'weekly' | 'biweekly'
export type DebtPayoffMethod = 'snowball' | 'avalanche'
export type ScheduledStatus = 'pending' | 'posted' | 'skipped'
export type MobileTab =
  | 'home'
  | 'budget'
  | 'activity'
  | 'plan'
  | 'more'
  | 'accounts'
  | 'reports'
  | 'add'
  | 'transfer'
  /** @deprecated migrated to `budget` */
  | 'categories'
export type RecurringFrequency = 'monthly' | 'weekly' | 'yearly' | 'custom'
export type BudgetMonthKey = string | 'default'

/** Prefill when adding from a category tile */
export interface TransactionDraft {
  type: EntryType
  categoryId: string
}

export interface TransactionSplit {
  id: string
  categoryId: string
  amount: number
  note?: string
}

export interface BudgetAccount {
  id: string
  name: string
  color: string
  openingBalance: number
  /** cash/asset = assets; credit/loan = liabilities (balance = amount owed) */
  kind: AccountKind
  /** ISO 4217 */
  currency: string
  /** Annual percentage rate for debt tools (e.g. 18.5) */
  apr?: number
  /** Optional solid avatar image (compressed as data URL). */
  iconDataUrl?: string
  /** When false, omit from Overall balance / net worth. Default true. */
  includeInOverall?: boolean
  createdAt: string
}

export interface Category {
  id: string
  name: string
  type: EntryType
  icon: CategoryIcon
  /** Parent category id for subcategories (one level deep). */
  parentId?: string
  /** Include in tax-related reports */
  taxRelevant?: boolean
  createdAt: string
}

export interface Transaction {
  id: string
  accountId: string
  categoryId: string
  type: TransactionType
  amount: number
  note: string
  date: string // YYYY-MM-DD
  transferAccountId?: string
  /** Amount credited to transferAccountId when currencies differ */
  transferAmountTo?: number
  /** Balance correction without income, expense, or transfer. */
  adjustmentDirection?: AdjustmentDirection
  receiptDataUrl?: string
  recurringId?: string
  scheduledId?: string
  /** Links a contribution / withdrawal to a savings goal */
  goalId?: string
  payee?: string
  splits?: TransactionSplit[]
  /** Freeform labels for search / filter */
  tags?: string[]
  /** @deprecated legacy name field used only during migration */
  category?: string
}

export interface CategoryBudget {
  id: string
  categoryId: string
  /** YYYY-MM for a specific month, or 'default' for every month */
  monthKey: BudgetMonthKey
  /** Assigned / funded amount for the envelope */
  amount: number
}

export interface RecurringRule {
  id: string
  accountId: string
  categoryId: string
  type: EntryType
  amount: number
  note: string
  payee?: string
  frequency: RecurringFrequency
  dayOfMonth?: number
  dayOfWeek?: number
  /** Days between posts when frequency is `custom` (min 1). */
  intervalDays?: number
  /** Stop after this many posted occurrences (including past). */
  endAfterCount?: number
  nextDate: string
  active: boolean
}

export interface Goal {
  id: string
  name: string
  targetAmount: number
  currentAmount: number
  /** Account money is drawn from when contributing */
  accountId?: string
  deadline?: string
  createdAt: string
}

export interface FxRate {
  id: string
  from: string
  to: string
  /** Multiply amount in `from` by rate to get `to` */
  rate: number
  asOf: string
}

export interface CategorizationRule {
  id: string
  priority: number
  active: boolean
  categoryId: string
  payeeContains?: string
  noteContains?: string
  tag?: string
  /** Replace matched payee with this string when applying */
  payeeNormalize?: string
}

export interface ScheduledTransaction {
  id: string
  accountId: string
  categoryId: string
  type: EntryType
  amount: number
  note: string
  payee?: string
  date: string
  status: ScheduledStatus
  remind: boolean
}

export interface DebtPlan {
  id: string
  method: DebtPayoffMethod
  /** Extra monthly payment beyond minimums */
  extraPayment: number
  /** accountId → minimum monthly payment */
  minimums: Record<string, number>
  updatedAt: string
}

export interface AppSettings {
  theme: ThemeMode
  /** Accent / surface palette — works with light and dark mode */
  palette: ColorPalette
  activeAccountId: AccountFilter
  monthKey: string
  mobileTab: MobileTab
  balancesHidden: boolean
  lastReviewDate: string | null
  lastAccountId: string | null
  lastExpenseCategoryId: string | null
  lastIncomeCategoryId: string | null
  /** When true, first open each day exports/replaces the daily backup file */
  dailyAutoBackup: boolean
  lastAutoBackupDate: string | null
  /** Display name of the chosen replace file (handle lives in IndexedDB) */
  autoBackupFileName: string | null
  /** When set, app requires PIN unlock on open */
  pinEnabled: boolean
  /** SHA-256 hex of PIN + salt (empty when disabled) */
  pinHash: string
  pinSalt: string
  /** YYYY-MM-DD — last day alert toast was shown (once per day) */
  lastAlertToastDate: string | null
  /** Display / net-worth currency */
  baseCurrency: string
  budgetPeriod: BudgetPeriod
  /** Day of month (1–28) for monthly; weekday 0–6 (Mon=1) for weekly/biweekly */
  periodAnchor: number
  /** Dismissed subscription suggestion keys (payee|amount) */
  dismissedSubscriptionKeys: string[]
  /** Web notification permission prompt shown */
  notifyPrompted: boolean
}

export const ACCOUNT_COLORS = [
  '#B91C1C',
  '#991B1B',
  '#DC2626',
  '#7F1D1D',
  '#EAB308',
  '#EF4444',
  '#450A0A',
  '#CA8A04',
] as const

export const COMMON_CURRENCIES = [
  'MMK',
  'USD',
  'EUR',
  'GBP',
  'THB',
  'SGD',
  'JPY',
  'CNY',
  'KRW',
  'INR',
  'AUD',
  'CAD',
] as const

const DEFAULT_EXPENSE: { name: string; icon: CategoryIcon }[] = [
  { name: 'Food', icon: 'utensils' },
  { name: 'Transport', icon: 'car' },
  { name: 'Rent', icon: 'home' },
  { name: 'Utilities', icon: 'zap' },
  { name: 'Shopping', icon: 'shopping-bag' },
  { name: 'Health', icon: 'heart' },
  { name: 'Entertainment', icon: 'clapperboard' },
  { name: 'Education', icon: 'graduation-cap' },
  { name: 'Other', icon: 'circle' },
]

const DEFAULT_INCOME: { name: string; icon: CategoryIcon }[] = [
  { name: 'Salary', icon: 'briefcase' },
  { name: 'Freelance', icon: 'laptop' },
  { name: 'Business', icon: 'trending-up' },
  { name: 'Gift', icon: 'gift' },
  { name: 'Other', icon: 'circle' },
]

export function isLiabilityKind(kind: AccountKind): boolean {
  return kind === 'credit' || kind === 'loan'
}

export function isAssetKind(kind: AccountKind): boolean {
  return kind === 'cash' || kind === 'asset'
}

export function createDefaultAccount(): BudgetAccount {
  return {
    id: createId(),
    name: 'Cash',
    color: ACCOUNT_COLORS[0],
    openingBalance: 0,
    kind: 'cash',
    currency: 'MMK',
    includeInOverall: true,
    createdAt: new Date().toISOString(),
  }
}

export function createDefaultCategories(): Category[] {
  const now = new Date().toISOString()
  return [
    ...DEFAULT_EXPENSE.map((item) => ({
      id: createId(),
      name: item.name,
      type: 'expense' as const,
      icon: item.icon,
      createdAt: now,
    })),
    ...DEFAULT_INCOME.map((item) => ({
      id: createId(),
      name: item.name,
      type: 'income' as const,
      icon: item.icon,
      createdAt: now,
    })),
  ]
}

export function createCategory(input: {
  name: string
  type: EntryType
  icon?: CategoryIcon
  parentId?: string
  taxRelevant?: boolean
}): Category {
  const name = input.name.trim()
  return {
    id: createId(),
    name,
    type: input.type,
    icon: input.icon ?? suggestCategoryIcon(name),
    ...(input.parentId ? { parentId: input.parentId } : {}),
    ...(input.taxRelevant ? { taxRelevant: true } : {}),
    createdAt: new Date().toISOString(),
  }
}

export function createDefaultSettings(monthKey: string): AppSettings {
  return {
    theme: 'dark',
    palette: 'crimson',
    activeAccountId: 'all',
    monthKey,
    mobileTab: 'home',
    balancesHidden: false,
    lastReviewDate: null,
    lastAccountId: null,
    lastExpenseCategoryId: null,
    lastIncomeCategoryId: null,
    dailyAutoBackup: true,
    lastAutoBackupDate: null,
    autoBackupFileName: null,
    pinEnabled: false,
    pinHash: '',
    pinSalt: '',
    lastAlertToastDate: null,
    baseCurrency: 'MMK',
    budgetPeriod: 'monthly',
    periodAnchor: 1,
    dismissedSubscriptionKeys: [],
    notifyPrompted: false,
  }
}

/** Category amounts for expense/income — respects splits. */
export function transactionCategoryAmounts(
  tx: Transaction,
): { categoryId: string; amount: number }[] {
  if (tx.type !== 'income' && tx.type !== 'expense') return []
  if (tx.splits && tx.splits.length > 0) {
    return tx.splits.map((s) => ({
      categoryId: s.categoryId,
      amount: s.amount,
    }))
  }
  return [{ categoryId: tx.categoryId, amount: tx.amount }]
}
