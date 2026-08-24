import { useEffect, useState } from 'react'
import {
  migrateLocalData,
  saveAccounts,
  saveBudgets,
  saveCategories,
  saveDebtPlans,
  saveFxRates,
  saveGoals,
  saveRecurring,
  saveRules,
  saveScheduled,
  saveSettings,
  saveTransactions,
} from '@/lib/storage'
import { applyDueRecurring } from '@/lib/recurring'
import { applyDueScheduled } from '@/lib/scheduled'
import { accountBalance } from '@/lib/ledger'
import { netWorthInBase } from '@/lib/netWorth'
import { findRate } from '@/lib/fx'
import { todayISO } from '@/lib/format'
import { createDefaultDebtPlan } from '@/lib/debt'
import {
  ACCOUNT_COLORS,
  createCategory,
  type AccountFilter,
  type AccountKind,
  type AdjustmentDirection,
  type AppSettings,
  type BudgetAccount,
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
  type Transaction,
  type TransactionSplit,
} from '@/types'
import type { CategoryIcon } from '@/lib/categoryIcons'
import {
  reorderChildCategories,
  reorderTopLevelCategories,
} from '@/lib/categories'
import { createId } from '@/lib/id'

export function useBudget() {
  const initial = migrateLocalData()
  const [accounts, setAccounts] = useState<BudgetAccount[]>(() => initial.accounts)
  const [categories, setCategories] = useState<Category[]>(
    () => initial.categories,
  )
  const [transactions, setTransactions] = useState<Transaction[]>(
    () => initial.transactions,
  )
  const [budgets, setBudgets] = useState<CategoryBudget[]>(() => initial.budgets)
  const [recurring, setRecurring] = useState<RecurringRule[]>(
    () => initial.recurring,
  )
  const [goals, setGoals] = useState<Goal[]>(() => initial.goals)
  const [fxRates, setFxRates] = useState<FxRate[]>(() => initial.fxRates)
  const [rules, setRules] = useState<CategorizationRule[]>(() => initial.rules)
  const [scheduled, setScheduled] = useState<ScheduledTransaction[]>(
    () => initial.scheduled,
  )
  const [debtPlans, setDebtPlans] = useState<DebtPlan[]>(() => {
    if (initial.debtPlans.length > 0) return initial.debtPlans
    return [createDefaultDebtPlan()]
  })
  const [settings, setSettings] = useState<AppSettings>(() => initial.settings)

  useEffect(() => {
    saveAccounts(accounts)
  }, [accounts])

  useEffect(() => {
    saveCategories(categories)
  }, [categories])

  useEffect(() => {
    saveTransactions(transactions)
  }, [transactions])

  useEffect(() => {
    saveBudgets(budgets)
  }, [budgets])

  useEffect(() => {
    saveRecurring(recurring)
  }, [recurring])

  useEffect(() => {
    saveGoals(goals)
  }, [goals])

  useEffect(() => {
    saveFxRates(fxRates)
  }, [fxRates])

  useEffect(() => {
    saveRules(rules)
  }, [rules])

  useEffect(() => {
    saveScheduled(scheduled)
  }, [scheduled])

  useEffect(() => {
    saveDebtPlans(debtPlans)
  }, [debtPlans])

  useEffect(() => {
    saveSettings(settings)
  }, [settings])

  function addTransaction(tx: Omit<Transaction, 'id'>) {
    const next: Transaction = { ...tx, id: createId() }
    setTransactions((prev) => [next, ...prev])
    if (tx.type === 'income' || tx.type === 'expense') {
      setSettings((prev) => ({
        ...prev,
        lastAccountId: tx.accountId,
        lastExpenseCategoryId:
          tx.type === 'expense' ? tx.categoryId : prev.lastExpenseCategoryId,
        lastIncomeCategoryId:
          tx.type === 'income' ? tx.categoryId : prev.lastIncomeCategoryId,
      }))
    }
  }

  function updateTransaction(id: string, patch: Partial<Omit<Transaction, 'id'>>) {
    setTransactions((prev) =>
      prev.map((tx) => (tx.id === id ? { ...tx, ...patch } : tx)),
    )
  }

  function deleteTransaction(id: string) {
    setTransactions((prev) => prev.filter((tx) => tx.id !== id))
  }

  function bulkUpdateTransactions(
    ids: string[],
    patch: Partial<Omit<Transaction, 'id'>>,
  ) {
    if (ids.length === 0) return
    const idSet = new Set(ids)
    const category = patch.categoryId
      ? categories.find((c) => c.id === patch.categoryId)
      : undefined
    setTransactions((prev) =>
      prev.map((tx) => {
        if (!idSet.has(tx.id)) return tx
        const next: Transaction = { ...tx }
        if (patch.accountId) next.accountId = patch.accountId
        if (
          patch.categoryId &&
          category &&
          (tx.type === 'income' || tx.type === 'expense') &&
          tx.type === category.type
        ) {
          next.categoryId = patch.categoryId
        }
        if ('tags' in patch) {
          next.tags = patch.tags?.length ? patch.tags : undefined
        }
        // Allow other safe fields if passed
        if (patch.note !== undefined) next.note = patch.note
        if (patch.payee !== undefined) next.payee = patch.payee
        return next
      }),
    )
  }

  function bulkDeleteTransactions(ids: string[]) {
    if (ids.length === 0) return
    const idSet = new Set(ids)
    setTransactions((prev) => prev.filter((tx) => !idSet.has(tx.id)))
  }

  function addTransfer(input: {
    fromAccountId: string
    toAccountId: string
    amount: number
    note: string
    date: string
    transferAmountTo?: number
  }) {
    if (input.fromAccountId === input.toAccountId || input.amount <= 0) {
      return null
    }
    const from = accounts.find((a) => a.id === input.fromAccountId)
    const to = accounts.find((a) => a.id === input.toAccountId)
    if (!from || !to) return null

    const fromCur = from.currency || 'MMK'
    const toCur = to.currency || 'MMK'
    let transferAmountTo = input.transferAmountTo

    if (fromCur !== toCur) {
      if (!(transferAmountTo && transferAmountTo > 0)) {
        const rate = findRate(fxRates, fromCur, toCur)
        if (!rate) return null
        transferAmountTo = input.amount * rate
      }
    } else {
      transferAmountTo = undefined
    }

    const tx: Transaction = {
      id: createId(),
      accountId: input.fromAccountId,
      transferAccountId: input.toAccountId,
      categoryId: '',
      type: 'transfer',
      amount: input.amount,
      transferAmountTo,
      note: input.note.trim(),
      date: input.date,
    }
    setTransactions((prev) => [tx, ...prev])
    return tx
  }

  function addAdjustment(input: {
    accountId: string
    direction: AdjustmentDirection
    amount: number
    note: string
    date: string
  }) {
    if (input.amount <= 0 || !input.accountId) return null
    const tx: Transaction = {
      id: createId(),
      accountId: input.accountId,
      categoryId: '',
      type: 'adjustment',
      adjustmentDirection: input.direction,
      amount: input.amount,
      note: input.note.trim(),
      date: input.date,
    }
    setTransactions((prev) => [tx, ...prev])
    setSettings((prev) => ({
      ...prev,
      lastAccountId: input.accountId,
    }))
    return tx
  }

  function addAccount(input: {
    name: string
    openingBalance?: number
    color?: string
    iconDataUrl?: string
    kind?: AccountKind
    currency?: string
    apr?: number
    includeInOverall?: boolean
  }) {
    const name = input.name.trim()
    if (!name) return null

    const color =
      input.color ??
      ACCOUNT_COLORS[accounts.length % ACCOUNT_COLORS.length]

    const account: BudgetAccount = {
      id: createId(),
      name,
      color,
      openingBalance: input.openingBalance ?? 0,
      kind: input.kind ?? 'cash',
      currency: (input.currency || settings.baseCurrency || 'MMK').toUpperCase(),
      apr: input.apr,
      iconDataUrl: input.iconDataUrl,
      includeInOverall: input.includeInOverall !== false,
      createdAt: new Date().toISOString(),
    }
    setAccounts((prev) => [...prev, account])
    return account
  }

  function updateAccount(
    id: string,
    patch: Partial<
      Pick<
        BudgetAccount,
        | 'name'
        | 'color'
        | 'openingBalance'
        | 'iconDataUrl'
        | 'kind'
        | 'currency'
        | 'apr'
        | 'includeInOverall'
      >
    >,
  ) {
    setAccounts((prev) =>
      prev.map((a) => {
        if (a.id !== id) return a
        const hasIcon = Object.prototype.hasOwnProperty.call(
          patch,
          'iconDataUrl',
        )
        return {
          ...a,
          ...patch,
          currency: patch.currency
            ? patch.currency.toUpperCase()
            : a.currency,
          iconDataUrl: hasIcon ? patch.iconDataUrl || undefined : a.iconDataUrl,
          name: patch.name !== undefined ? patch.name.trim() || a.name : a.name,
        }
      }),
    )
  }

  function deleteAccount(id: string) {
    if (accounts.length <= 1) return false

    const remaining = accounts.filter((a) => a.id !== id)
    const fallbackId = remaining[0].id

    setAccounts(remaining)
    setTransactions((prev) =>
      prev
        .filter(
          (tx) =>
            !(
              tx.type === 'transfer' &&
              (tx.accountId === id || tx.transferAccountId === id)
            ),
        )
        .map((tx) =>
          tx.accountId === id ? { ...tx, accountId: fallbackId } : tx,
        ),
    )
    setSettings((prev) =>
      prev.activeAccountId === id
        ? { ...prev, activeAccountId: 'all' }
        : prev,
    )
    return true
  }

  function addCategory(input: {
    name: string
    type: EntryType
    icon?: CategoryIcon
    parentId?: string
    taxRelevant?: boolean
  }) {
    const name = input.name.trim()
    if (!name) return null

    let parentId = input.parentId
    if (parentId) {
      const parent = categories.find((c) => c.id === parentId)
      if (!parent || parent.type !== input.type || parent.parentId) {
        return null
      }
    } else {
      parentId = undefined
    }

    const siblingParentId = parentId ?? undefined
    const duplicate = categories.some(
      (c) =>
        c.type === input.type &&
        (c.parentId ?? undefined) === siblingParentId &&
        c.name.toLowerCase() === name.toLowerCase(),
    )
    if (duplicate) return null

    const category = createCategory({
      name,
      type: input.type,
      icon: input.icon,
      parentId,
      taxRelevant: input.taxRelevant,
    })
    setCategories((prev) => [...prev, category])
    return category
  }

  function updateCategory(
    id: string,
    patch: Partial<Pick<Category, 'name' | 'icon' | 'parentId' | 'taxRelevant'>>,
  ) {
    setCategories((prev) => {
      const target = prev.find((c) => c.id === id)
      if (!target) return prev

      let nextParentId =
        'parentId' in patch ? patch.parentId || undefined : target.parentId

      if (nextParentId) {
        const parent = prev.find((c) => c.id === nextParentId)
        if (
          !parent ||
          parent.id === id ||
          parent.type !== target.type ||
          parent.parentId ||
          prev.some((c) => c.parentId === id)
        ) {
          nextParentId = target.parentId
        }
      }

      const nextName =
        patch.name !== undefined ? patch.name.trim() || target.name : target.name

      const duplicate = prev.some(
        (c) =>
          c.id !== id &&
          c.type === target.type &&
          (c.parentId ?? undefined) === (nextParentId ?? undefined) &&
          c.name.toLowerCase() === nextName.toLowerCase(),
      )
      if (duplicate) return prev

      return prev.map((c) => {
        if (c.id !== id) return c
        const next: Category = {
          ...c,
          name: nextName,
          icon: patch.icon ?? c.icon,
        }
        if ('taxRelevant' in patch) {
          if (patch.taxRelevant) next.taxRelevant = true
          else delete next.taxRelevant
        }
        if (nextParentId) next.parentId = nextParentId
        else delete next.parentId
        return next
      })
    })
  }

  function reorderCategories(type: EntryType, orderedParentIds: string[]) {
    setCategories((prev) =>
      reorderTopLevelCategories(prev, type, orderedParentIds),
    )
  }

  function reorderSubcategories(parentId: string, orderedChildIds: string[]) {
    setCategories((prev) =>
      reorderChildCategories(prev, parentId, orderedChildIds),
    )
  }

  function deleteCategory(id: string) {
    const target = categories.find((c) => c.id === id)
    if (!target) return false

    const removeIds = new Set([
      id,
      ...categories.filter((c) => c.parentId === id).map((c) => c.id),
    ])

    const sameTypeRemaining = categories.filter(
      (c) => c.type === target.type && !removeIds.has(c.id) && !c.parentId,
    )
    if (sameTypeRemaining.length === 0) return false

    const fallback =
      sameTypeRemaining.find((c) => c.name.toLowerCase() === 'other') ??
      sameTypeRemaining[0]

    setCategories((prev) => prev.filter((c) => !removeIds.has(c.id)))
    setTransactions((prev) =>
      prev.map((tx) =>
        removeIds.has(tx.categoryId)
          ? { ...tx, categoryId: fallback.id }
          : tx,
      ),
    )
    setBudgets((prev) =>
      prev.filter((b) => !removeIds.has(b.categoryId)),
    )
    setRecurring((prev) =>
      prev.map((r) =>
        removeIds.has(r.categoryId)
          ? { ...r, categoryId: fallback.id }
          : r,
      ),
    )
    return true
  }

  function setBudget(categoryId: string, amount: number, monthKey: string | 'default' = 'default') {
    setBudgets((prev) => {
      const existing = prev.find(
        (b) => b.categoryId === categoryId && b.monthKey === monthKey,
      )
      if (amount <= 0) {
        return prev.filter((b) => b.id !== existing?.id)
      }
      if (existing) {
        return prev.map((b) =>
          b.id === existing.id ? { ...b, amount } : b,
        )
      }
      return [
        ...prev,
        {
          id: createId(),
          categoryId,
          monthKey,
          amount,
        },
      ]
    })
  }

  function addRecurring(input: Omit<RecurringRule, 'id'>) {
    const rule: RecurringRule = { ...input, id: createId() }
    setRecurring((prev) => [...prev, rule])
    return rule
  }

  function updateRecurring(
    id: string,
    patch: Partial<Omit<RecurringRule, 'id'>>,
  ) {
    setRecurring((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    )
  }

  function deleteRecurring(id: string) {
    setRecurring((prev) => prev.filter((r) => r.id !== id))
  }

  function materializeRecurring() {
    const applied = applyDueRecurring(recurring, transactions)
    const sched = applyDueScheduled(scheduled, applied.transactions)
    if (applied.created === 0 && sched.created === 0) {
      if (sched.scheduled !== scheduled) setScheduled(sched.scheduled)
      return { created: 0, dueForNotify: sched.dueForNotify }
    }
    if (applied.created > 0) setRecurring(applied.rules)
    setScheduled(sched.scheduled)
    setTransactions(sched.transactions)
    return {
      created: applied.created + sched.created,
      dueForNotify: sched.dueForNotify,
    }
  }

  function addGoal(input: {
    name: string
    targetAmount: number
    currentAmount?: number
    accountId?: string
    deadline?: string
  }) {
    const name = input.name.trim()
    if (!name || input.targetAmount <= 0) return null
    const goal: Goal = {
      id: createId(),
      name,
      targetAmount: input.targetAmount,
      currentAmount: input.currentAmount ?? 0,
      accountId: input.accountId,
      deadline: input.deadline,
      createdAt: new Date().toISOString(),
    }
    setGoals((prev) => [...prev, goal])
    return goal
  }

  function updateGoal(id: string, patch: Partial<Omit<Goal, 'id' | 'createdAt'>>) {
    setGoals((prev) =>
      prev.map((g) => {
        if (g.id !== id) return g
        return {
          ...g,
          ...patch,
          name: patch.name !== undefined ? patch.name.trim() || g.name : g.name,
        }
      }),
    )
  }

  function contributeGoal(
    id: string,
    amount: number,
    accountId: string,
  ): boolean {
    if (amount <= 0 || !accountId) return false
    const account = accounts.find((a) => a.id === accountId)
    const goal = goals.find((g) => g.id === id)
    if (!account || !goal) return false

    const balance = accountBalance(account, transactions)
    if (balance < amount) return false

    const tx: Transaction = {
      id: createId(),
      accountId,
      categoryId: '',
      type: 'adjustment',
      adjustmentDirection: 'decrease',
      amount,
      note: `Goal: ${goal.name}`,
      date: todayISO(),
      goalId: id,
    }
    setTransactions((prev) => [tx, ...prev])
    setGoals((prev) =>
      prev.map((g) =>
        g.id === id
          ? {
              ...g,
              currentAmount: g.currentAmount + amount,
              accountId: g.accountId || accountId,
            }
          : g,
      ),
    )
    setSettings((prev) => ({ ...prev, lastAccountId: accountId }))
    return true
  }

  function withdrawGoal(
    id: string,
    amount: number,
    accountId: string,
  ): boolean {
    if (amount <= 0 || !accountId) return false
    const account = accounts.find((a) => a.id === accountId)
    const goal = goals.find((g) => g.id === id)
    if (!account || !goal) return false
    if (amount > goal.currentAmount) return false

    const tx: Transaction = {
      id: createId(),
      accountId,
      categoryId: '',
      type: 'adjustment',
      adjustmentDirection: 'increase',
      amount,
      note: `Goal withdraw: ${goal.name}`,
      date: todayISO(),
      goalId: id,
    }
    setTransactions((prev) => [tx, ...prev])
    setGoals((prev) =>
      prev.map((g) =>
        g.id === id
          ? {
              ...g,
              currentAmount: Math.max(0, g.currentAmount - amount),
              accountId: g.accountId || accountId,
            }
          : g,
      ),
    )
    setSettings((prev) => ({ ...prev, lastAccountId: accountId }))
    return true
  }

  function deleteGoal(id: string) {
    setGoals((prev) => prev.filter((g) => g.id !== id))
  }

  function addScheduled(input: Omit<ScheduledTransaction, 'id' | 'status'>) {
    const item: ScheduledTransaction = {
      ...input,
      id: createId(),
      status: 'pending',
    }
    setScheduled((prev) => [...prev, item])
    return item
  }

  function updateScheduled(
    id: string,
    patch: Partial<Omit<ScheduledTransaction, 'id'>>,
  ) {
    setScheduled((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    )
  }

  function deleteScheduled(id: string) {
    setScheduled((prev) => prev.filter((s) => s.id !== id))
  }

  function updateDebtPlan(patch: Partial<Omit<DebtPlan, 'id'>>) {
    setDebtPlans((prev) => {
      const current = prev[0] ?? createDefaultDebtPlan()
      const next: DebtPlan = {
        ...current,
        ...patch,
        updatedAt: new Date().toISOString(),
      }
      return [next]
    })
  }

  function patchSettings(patch: Partial<AppSettings>) {
    setSettings((prev) => ({ ...prev, ...patch }))
  }

  function setTheme(theme: AppSettings['theme']) {
    patchSettings({ theme })
  }

  function setPalette(palette: AppSettings['palette']) {
    patchSettings({ palette })
  }

  function setActiveAccountId(activeAccountId: AccountFilter) {
    patchSettings({ activeAccountId })
  }

  function setMonthKey(monthKey: string) {
    patchSettings({ monthKey })
  }

  function setMobileTab(mobileTab: MobileTab) {
    patchSettings({ mobileTab })
  }

  function setBalancesHidden(balancesHidden: boolean) {
    patchSettings({ balancesHidden })
  }

  function markReviewed() {
    patchSettings({ lastReviewDate: todayISO() })
  }

  function replaceAllData(input: {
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
  }) {
    setAccounts(input.accounts)
    setCategories(input.categories)
    setTransactions(input.transactions)
    setBudgets(input.budgets)
    setRecurring(input.recurring)
    setGoals(input.goals)
    if (input.fxRates) setFxRates(input.fxRates)
    if (input.rules) setRules(input.rules)
    if (input.scheduled) setScheduled(input.scheduled)
    if (input.debtPlans) setDebtPlans(input.debtPlans)
    if (input.settings) {
      const patch = Object.fromEntries(
        Object.entries(input.settings).filter(([, v]) => v !== undefined),
      ) as Partial<AppSettings>
      setSettings((prev) => ({ ...prev, ...patch }))
    }
  }

  function clearAll() {
    setTransactions([])
  }

  const balances = Object.fromEntries(
    accounts.map((a) => [a.id, accountBalance(a, transactions)]),
  ) as Record<string, number>

  const nw = netWorthInBase(
    accounts,
    transactions,
    settings.baseCurrency || 'MMK',
    fxRates,
  )

  const overallBalance = nw.total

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
    balances,
    overallBalance,
    missingFx: nw.missingFx,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    bulkUpdateTransactions,
    bulkDeleteTransactions,
    addTransfer,
    addAdjustment,
    addAccount,
    updateAccount,
    deleteAccount,
    addCategory,
    updateCategory,
    reorderCategories,
    reorderSubcategories,
    deleteCategory,
    setBudget,
    addRecurring,
    updateRecurring,
    deleteRecurring,
    materializeRecurring,
    addGoal,
    updateGoal,
    contributeGoal,
    withdrawGoal,
    deleteGoal,
    addScheduled,
    updateScheduled,
    deleteScheduled,
    updateDebtPlan,
    setTheme,
    setPalette,
    setActiveAccountId,
    setMonthKey,
    setMobileTab,
    setBalancesHidden,
    markReviewed,
    patchSettings,
    replaceAllData,
    clearAll,
  }
}

export type { TransactionSplit }
