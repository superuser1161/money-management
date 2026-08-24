import type {
  Category,
  CategoryBudget,
  Transaction,
} from '@/types'
import { transactionCategoryAmounts } from '@/types'
import { resolveBudgetPeriod } from './periods'
import type { BudgetPeriod } from '@/types'

export interface EnvelopeRow {
  categoryId: string
  assigned: number
  activity: number
  available: number
  /** Rolled in from prior period leftover */
  rollover: number
}

export interface EnvelopeSummary {
  periodKey: string
  from: string
  to: string
  label: string
  income: number
  assigned: number
  readyToAssign: number
  rows: EnvelopeRow[]
}

function budgetAmountFor(
  budgets: CategoryBudget[],
  categoryId: string,
  periodKey: string,
): number {
  const specific = budgets.find(
    (b) => b.categoryId === categoryId && b.monthKey === periodKey,
  )
  if (specific) return specific.amount
  // Fall back to calendar month key or default
  const monthKey = periodKey.slice(0, 7)
  const month = budgets.find(
    (b) => b.categoryId === categoryId && b.monthKey === monthKey,
  )
  if (month) return month.amount
  const def = budgets.find(
    (b) => b.categoryId === categoryId && b.monthKey === 'default',
  )
  return def?.amount ?? 0
}

function activityInRange(
  transactions: Transaction[],
  categoryId: string,
  from: string,
  to: string,
  childIds: string[],
): number {
  const ids = new Set([categoryId, ...childIds])
  let sum = 0
  for (const tx of transactions) {
    if (tx.type !== 'expense') continue
    if (tx.date < from || tx.date > to) continue
    for (const part of transactionCategoryAmounts(tx)) {
      if (ids.has(part.categoryId)) sum += part.amount
    }
  }
  return sum
}

/**
 * YNAB-lite envelope math for one period.
 * Ready to Assign = income in period − sum(assigned this period)
 * Available = assigned + rollover − activity
 * Rollover = prior available (clamped ≥ 0) when positive leftover.
 */
export function buildEnvelopeSummary(input: {
  categories: Category[]
  budgets: CategoryBudget[]
  transactions: Transaction[]
  budgetPeriod: BudgetPeriod
  periodAnchor: number
  anchorDate: string
  /** When true, include prior leftover as rollover */
  rolloverEnabled?: boolean
}): EnvelopeSummary {
  const range = resolveBudgetPeriod(
    input.budgetPeriod,
    input.periodAnchor,
    input.anchorDate,
  )

  const income = input.transactions
    .filter(
      (tx) =>
        tx.type === 'income' &&
        tx.date >= range.from &&
        tx.date <= range.to,
    )
    .reduce((s, tx) => s + tx.amount, 0)

  const parents = input.categories.filter(
    (c) => c.type === 'expense' && !c.parentId,
  )

  const rows: EnvelopeRow[] = []
  let assignedTotal = 0

  // Prior period for rollover
  const prior = resolveBudgetPeriod(
    input.budgetPeriod,
    input.periodAnchor,
    // day before current period
    (() => {
      const d = new Date(range.from + 'T00:00:00')
      d.setDate(d.getDate() - 1)
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return `${y}-${m}-${day}`
    })(),
  )

  for (const cat of parents) {
    const children = input.categories
      .filter((c) => c.parentId === cat.id)
      .map((c) => c.id)
    const assigned = budgetAmountFor(input.budgets, cat.id, range.key)
    assignedTotal += assigned
    const activity = activityInRange(
      input.transactions,
      cat.id,
      range.from,
      range.to,
      children,
    )

    let rollover = 0
    if (input.rolloverEnabled !== false) {
      const priorAssigned = budgetAmountFor(
        input.budgets,
        cat.id,
        prior.key,
      )
      const priorActivity = activityInRange(
        input.transactions,
        cat.id,
        prior.from,
        prior.to,
        children,
      )
      rollover = Math.max(0, priorAssigned - priorActivity)
    }

    rows.push({
      categoryId: cat.id,
      assigned,
      activity,
      available: assigned + rollover - activity,
      rollover,
    })
  }

  return {
    periodKey: range.key,
    from: range.from,
    to: range.to,
    label: range.label,
    income,
    assigned: assignedTotal,
    readyToAssign: income - assignedTotal,
    rows,
  }
}
