import {
  createCategory,
  createDefaultAccount,
  createDefaultCategories,
  createDefaultSettings,
  type AccountFilter,
  type AccountKind,
  type AppSettings,
  type BudgetAccount,
  type BudgetPeriod,
  type CategorizationRule,
  type Category,
  type CategoryBudget,
  type DebtPlan,
  type EntryType,
  type FxRate,
  type Goal,
  type MobileTab,
  type RecurringRule,
  type ScheduledTransaction,
  type ThemeMode,
  type Transaction,
  type TransactionType,
} from '@/types'
import { isCategoryIcon, suggestCategoryIcon } from './categoryIcons'
import { normalizeCategoryParents } from './categories'
import { toMonthKey } from './format'
import { applyDueRecurring } from './recurring'
import { isColorPalette } from './themes'

const TX_KEY = 'mint-budget-transactions'
const ACCOUNTS_KEY = 'mint-budget-accounts'
const CATEGORIES_KEY = 'mint-budget-categories'
const SETTINGS_KEY = 'mint-budget-settings'
const BUDGETS_KEY = 'mint-budget-budgets'
const RECURRING_KEY = 'mint-budget-recurring'
const GOALS_KEY = 'mint-budget-goals'
const FX_KEY = 'mint-budget-fx-rates'
const RULES_KEY = 'mint-budget-rules'
const SCHEDULED_KEY = 'mint-budget-scheduled'
const DEBT_KEY = 'mint-budget-debt-plans'

function defaultSettings(): AppSettings {
  return createDefaultSettings(toMonthKey(new Date()))
}

function isTheme(value: unknown): value is ThemeMode {
  return value === 'light' || value === 'dark' || value === 'system'
}

function isMobileTab(value: unknown): value is MobileTab {
  return (
    value === 'home' ||
    value === 'budget' ||
    value === 'activity' ||
    value === 'plan' ||
    value === 'more' ||
    value === 'accounts' ||
    value === 'reports' ||
    value === 'categories' ||
    value === 'add' ||
    value === 'transfer'
  )
}

function normalizeMobileTab(tab: MobileTab): MobileTab {
  if (tab === 'categories') return 'budget'
  if (tab === 'add' || tab === 'transfer') return 'home'
  return tab
}

function isMonthKey(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}$/.test(value)
}

function isTxType(value: unknown): value is TransactionType {
  return (
    value === 'income' ||
    value === 'expense' ||
    value === 'transfer' ||
    value === 'adjustment'
  )
}

function isAccountKind(value: unknown): value is AccountKind {
  return (
    value === 'cash' ||
    value === 'credit' ||
    value === 'loan' ||
    value === 'asset'
  )
}

function isBudgetPeriod(value: unknown): value is BudgetPeriod {
  return value === 'monthly' || value === 'weekly' || value === 'biweekly'
}

function normalizeAccount(a: BudgetAccount): BudgetAccount {
  return {
    id: a.id,
    name: a.name,
    color: a.color,
    openingBalance: Number.isFinite(a.openingBalance) ? a.openingBalance : 0,
    kind: isAccountKind(a.kind) ? a.kind : 'cash',
    currency:
      typeof a.currency === 'string' && a.currency.length >= 3
        ? a.currency.toUpperCase()
        : 'MMK',
    apr: typeof a.apr === 'number' && Number.isFinite(a.apr) ? a.apr : undefined,
    iconDataUrl: typeof a.iconDataUrl === 'string' ? a.iconDataUrl : undefined,
    createdAt: a.createdAt,
  }
}

export function loadAccounts(): BudgetAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as BudgetAccount[]
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(
        (a) =>
          a &&
          typeof a.id === 'string' &&
          typeof a.name === 'string' &&
          typeof a.color === 'string' &&
          typeof a.openingBalance === 'number' &&
          typeof a.createdAt === 'string',
      )
      .map(normalizeAccount)
  } catch {
    return []
  }
}

export function saveAccounts(accounts: BudgetAccount[]) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts))
}

export function loadCategories(): Category[] {
  try {
    const raw = localStorage.getItem(CATEGORIES_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Category[]
    if (!Array.isArray(parsed)) return []
    const cleaned = parsed
      .filter((c) => c && typeof c.id === 'string' && typeof c.name === 'string')
      .map((c) => {
        const parentId =
          typeof c.parentId === 'string' && c.parentId ? c.parentId : undefined
        return {
          id: c.id,
          name: c.name,
          type: c.type === 'income' ? ('income' as const) : ('expense' as const),
          icon: isCategoryIcon(c.icon) ? c.icon : suggestCategoryIcon(c.name),
          createdAt:
            typeof c.createdAt === 'string'
              ? c.createdAt
              : new Date().toISOString(),
          ...(parentId ? { parentId } : {}),
          ...(c.taxRelevant ? { taxRelevant: true } : {}),
        }
      })
    return normalizeCategoryParents(cleaned)
  } catch {
    return []
  }
}

export function saveCategories(categories: Category[]) {
  localStorage.setItem(CATEGORIES_KEY, JSON.stringify(categories))
}

export function loadTransactions(): Transaction[] {
  try {
    const raw = localStorage.getItem(TX_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Transaction[]
    if (!Array.isArray(parsed)) return []
    return parsed.map((tx) => ({
      ...tx,
      type: isTxType(tx.type) ? tx.type : 'expense',
    }))
  } catch {
    return []
  }
}

export function saveTransactions(transactions: Transaction[]) {
  localStorage.setItem(TX_KEY, JSON.stringify(transactions))
}

export function loadBudgets(): CategoryBudget[] {
  try {
    const raw = localStorage.getItem(BUDGETS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as CategoryBudget[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveBudgets(budgets: CategoryBudget[]) {
  localStorage.setItem(BUDGETS_KEY, JSON.stringify(budgets))
}

export function loadRecurring(): RecurringRule[] {
  try {
    const raw = localStorage.getItem(RECURRING_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as RecurringRule[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveRecurring(rules: RecurringRule[]) {
  localStorage.setItem(RECURRING_KEY, JSON.stringify(rules))
}

export function loadGoals(): Goal[] {
  try {
    const raw = localStorage.getItem(GOALS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Goal[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveGoals(goals: Goal[]) {
  localStorage.setItem(GOALS_KEY, JSON.stringify(goals))
}

function loadJsonArray<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return []
    const parsed = JSON.parse(raw) as T[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function loadFxRates(): FxRate[] {
  return loadJsonArray<FxRate>(FX_KEY)
}

export function saveFxRates(rates: FxRate[]) {
  localStorage.setItem(FX_KEY, JSON.stringify(rates))
}

export function loadRules(): CategorizationRule[] {
  return loadJsonArray<CategorizationRule>(RULES_KEY)
}

export function saveRules(rules: CategorizationRule[]) {
  localStorage.setItem(RULES_KEY, JSON.stringify(rules))
}

export function loadScheduled(): ScheduledTransaction[] {
  return loadJsonArray<ScheduledTransaction>(SCHEDULED_KEY)
}

export function saveScheduled(items: ScheduledTransaction[]) {
  localStorage.setItem(SCHEDULED_KEY, JSON.stringify(items))
}

export function loadDebtPlans(): DebtPlan[] {
  return loadJsonArray<DebtPlan>(DEBT_KEY)
}

export function saveDebtPlans(plans: DebtPlan[]) {
  localStorage.setItem(DEBT_KEY, JSON.stringify(plans))
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return defaultSettings()
    const parsed = JSON.parse(raw) as Partial<AppSettings>
    const base = defaultSettings()
    const theme = isTheme(parsed.theme) ? parsed.theme : base.theme
    const palette = isColorPalette(parsed.palette) ? parsed.palette : base.palette
    const activeAccountId: AccountFilter =
      typeof parsed.activeAccountId === 'string' ? parsed.activeAccountId : 'all'
    const monthKey = isMonthKey(parsed.monthKey)
      ? parsed.monthKey
      : toMonthKey(new Date())
    const rawTab = isMobileTab(parsed.mobileTab) ? parsed.mobileTab : 'home'
    const mobileTab = normalizeMobileTab(rawTab)

    return {
      ...base,
      ...parsed,
      theme,
      palette,
      activeAccountId,
      monthKey,
      mobileTab,
      balancesHidden: Boolean(parsed.balancesHidden),
      lastReviewDate:
        typeof parsed.lastReviewDate === 'string' ? parsed.lastReviewDate : null,
      lastAccountId:
        typeof parsed.lastAccountId === 'string' ? parsed.lastAccountId : null,
      lastExpenseCategoryId:
        typeof parsed.lastExpenseCategoryId === 'string'
          ? parsed.lastExpenseCategoryId
          : null,
      lastIncomeCategoryId:
        typeof parsed.lastIncomeCategoryId === 'string'
          ? parsed.lastIncomeCategoryId
          : null,
      dailyAutoBackup:
        parsed.dailyAutoBackup === undefined
          ? true
          : Boolean(parsed.dailyAutoBackup),
      lastAutoBackupDate:
        typeof parsed.lastAutoBackupDate === 'string'
          ? parsed.lastAutoBackupDate
          : null,
      autoBackupFileName:
        typeof parsed.autoBackupFileName === 'string'
          ? parsed.autoBackupFileName
          : null,
      pinEnabled: Boolean(parsed.pinEnabled),
      pinHash: typeof parsed.pinHash === 'string' ? parsed.pinHash : '',
      pinSalt: typeof parsed.pinSalt === 'string' ? parsed.pinSalt : '',
      lastAlertToastDate:
        typeof parsed.lastAlertToastDate === 'string'
          ? parsed.lastAlertToastDate
          : null,
      baseCurrency:
        typeof parsed.baseCurrency === 'string' && parsed.baseCurrency.length >= 3
          ? parsed.baseCurrency.toUpperCase()
          : 'MMK',
      budgetPeriod: isBudgetPeriod(parsed.budgetPeriod)
        ? parsed.budgetPeriod
        : 'monthly',
      periodAnchor:
        typeof parsed.periodAnchor === 'number' && Number.isFinite(parsed.periodAnchor)
          ? parsed.periodAnchor
          : 1,
      dismissedSubscriptionKeys: Array.isArray(parsed.dismissedSubscriptionKeys)
        ? parsed.dismissedSubscriptionKeys.filter((k) => typeof k === 'string')
        : [],
      notifyPrompted: Boolean(parsed.notifyPrompted),
    }
  } catch {
    return defaultSettings()
  }
}

export function saveSettings(settings: AppSettings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
}

function ensureOtherCategory(
  categories: Category[],
  type: EntryType,
): { categories: Category[]; otherId: string } {
  const existing = categories.find(
    (c) => c.type === type && c.name.toLowerCase() === 'other',
  )
  if (existing) return { categories, otherId: existing.id }
  const other = createCategory({ name: 'Other', type, icon: 'circle' })
  return { categories: [...categories, other], otherId: other.id }
}

export interface LocalBudgetData {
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

/** Ensure accounts + categories exist; migrate legacy transactions. */
export function migrateLocalData(): LocalBudgetData {
  let accounts = loadAccounts()
  let categories = loadCategories()
  let transactions = loadTransactions()
  let budgets = loadBudgets()
  let recurring = loadRecurring()
  let goals = loadGoals()
  let fxRates = loadFxRates()
  let rules = loadRules()
  let scheduled = loadScheduled()
  let debtPlans = loadDebtPlans()
  let settings = loadSettings()
  let dirtyTx = false
  let dirtyCats = false
  let dirtyRecurring = false
  let dirtyAccounts = false

  if (accounts.length === 0) {
    const fallback = createDefaultAccount()
    accounts = [fallback]
    transactions = transactions.map((tx) => ({
      ...tx,
      accountId: tx.accountId || fallback.id,
    }))
    dirtyTx = true
    dirtyAccounts = true
  } else {
    const normalized = accounts.map(normalizeAccount)
    if (JSON.stringify(normalized) !== JSON.stringify(accounts)) {
      accounts = normalized
      dirtyAccounts = true
    }
    const validIds = new Set(accounts.map((a) => a.id))
    const fallbackId = accounts[0].id
    transactions = transactions.map((tx) => {
      if (tx.accountId && validIds.has(tx.accountId)) return tx
      dirtyTx = true
      return { ...tx, accountId: fallbackId }
    })
  }

  if (categories.length === 0) {
    categories = createDefaultCategories()
    dirtyCats = true
  } else {
    const normalized = normalizeCategoryParents(categories)
    if (JSON.stringify(normalized) !== JSON.stringify(categories)) {
      categories = normalized
      dirtyCats = true
    }
  }

  const catById = new Map(categories.map((c) => [c.id, c]))

  transactions = transactions.map((tx) => {
    if (tx.type === 'transfer' || tx.type === 'adjustment') {
      const { category: _legacy, ...rest } = tx
      if (tx.category !== undefined) dirtyTx = true
      return { ...rest, categoryId: rest.categoryId || '' }
    }

    if (tx.categoryId && catById.has(tx.categoryId)) {
      const { category: _legacy, ...rest } = tx
      if (tx.category !== undefined) dirtyTx = true
      return rest
    }

    dirtyTx = true
    const legacyName = (tx.category || 'Other').trim() || 'Other'
    const type: EntryType = tx.type === 'income' ? 'income' : 'expense'

    let match = categories.find(
      (c) =>
        c.type === type && c.name.toLowerCase() === legacyName.toLowerCase(),
    )
    if (!match) {
      match = createCategory({ name: legacyName, type })
      categories = [...categories, match]
      catById.set(match.id, match)
      dirtyCats = true
    }

    const { category: _legacy, ...rest } = tx
    return { ...rest, categoryId: match.id, type }
  })

  for (const type of ['expense', 'income'] as const) {
    if (!categories.some((c) => c.type === type)) {
      const ensured = ensureOtherCategory(categories, type)
      categories = ensured.categories
      dirtyCats = true
    }
  }

  const applied = applyDueRecurring(recurring, transactions)
  if (applied.created > 0 || applied.rules !== recurring) {
    recurring = applied.rules
    transactions = applied.transactions
    dirtyTx = true
    dirtyRecurring = true
  }

  if (dirtyCats) saveCategories(categories)
  if (dirtyTx) saveTransactions(transactions)
  if (dirtyRecurring) saveRecurring(recurring)
  if (dirtyAccounts) saveAccounts(accounts)

  if (
    settings.activeAccountId !== 'all' &&
    !accounts.some((a) => a.id === settings.activeAccountId)
  ) {
    settings = { ...settings, activeAccountId: 'all' }
    saveSettings(settings)
  }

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
