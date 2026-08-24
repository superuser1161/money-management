import { formatMoney, shiftMonth, toMonthKey } from '@/lib/format'
import {
  categoryGroupIds,
  formatCategoryLabel,
  rollupCategoryAmount,
} from '@/lib/categories'
import type {
  Category,
  CategoryBudget,
  Transaction,
} from '@/types'

export interface Insight {
  id: string
  title: string
  detail: string
  tone: 'neutral' | 'good' | 'warn'
}

function sumByCategory(txs: Transaction[]) {
  const map = new Map<string, number>()
  for (const tx of txs) {
    if (tx.type !== 'expense') continue
    map.set(tx.categoryId, (map.get(tx.categoryId) ?? 0) + tx.amount)
  }
  return map
}

export function buildInsights(input: {
  monthKey: string
  monthTx: Transaction[]
  allTx: Transaction[]
  categories: Category[]
  budgets: CategoryBudget[]
}): Insight[] {
  const { monthKey, monthTx, allTx, categories, budgets } = input
  const insights: Insight[] = []
  const catName = (id: string) => formatCategoryLabel(categories, id)

  const expenses = monthTx.filter((t) => t.type === 'expense')
  const income = monthTx
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + t.amount, 0)
  const expenseTotal = expenses.reduce((s, t) => s + t.amount, 0)

  if (income > 0 || expenseTotal > 0) {
    const saved = income - expenseTotal
    insights.push({
      id: 'cashflow',
      title: saved >= 0 ? 'On track this month' : 'Spending ahead of income',
      detail:
        saved >= 0
          ? `You kept ${formatMoney(saved)} so far.`
          : `Expenses exceed income by ${formatMoney(-saved)}.`,
      tone: saved >= 0 ? 'good' : 'warn',
    })
  }

  const prevKey = shiftMonth(monthKey, -1)
  const prevExpenses = allTx.filter(
    (t) => t.type === 'expense' && toMonthKey(t.date) === prevKey,
  )
  const prevTotal = prevExpenses.reduce((s, t) => s + t.amount, 0)
  if (prevTotal > 0 && expenseTotal > 0) {
    const delta = ((expenseTotal - prevTotal) / prevTotal) * 100
    insights.push({
      id: 'mom',
      title:
        delta > 5
          ? 'Spending up vs last month'
          : delta < -5
            ? 'Spending down vs last month'
            : 'Spending similar to last month',
      detail: `${delta >= 0 ? '+' : ''}${delta.toFixed(0)}% compared with ${prevKey}.`,
      tone: delta > 15 ? 'warn' : delta < -5 ? 'good' : 'neutral',
    })
  }

  const byCat = sumByCategory(expenses)
  const top = [...byCat.entries()].sort((a, b) => b[1] - a[1])[0]
  if (top && expenseTotal > 0) {
    const pct = Math.round((top[1] / expenseTotal) * 100)
    insights.push({
      id: 'top-cat',
      title: `${catName(top[0])} leads spending`,
      detail: `${pct}% of this month’s expenses (${formatMoney(top[1])}).`,
      tone: 'neutral',
    })
  }

  for (const category of categories) {
    if (category.type !== 'expense') continue
    const isParent = !category.parentId
    const limit = isParent
      ? rollupBudgetAmount(budgets, categories, category.id, monthKey)
      : resolveBudgetAmount(budgets, category.id, monthKey)
    if (limit == null || limit <= 0) continue
    const spent = isParent
      ? rollupCategoryAmount(byCat, categories, category.id)
      : (byCat.get(category.id) ?? 0)
    const pct = spent / limit
    if (pct >= 1) {
      insights.push({
        id: `budget-over-${category.id}`,
        title: `${catName(category.id)} over budget`,
        detail: `Used ${formatMoney(spent)} of ${formatMoney(limit)}.`,
        tone: 'warn',
      })
    } else if (pct >= 0.8) {
      insights.push({
        id: `budget-near-${category.id}`,
        title: `${catName(category.id)} nearing limit`,
        detail: `${Math.round(pct * 100)}% of budget used.`,
        tone: 'warn',
      })
    }
  }

  return insights.slice(0, 5)
}

export function resolveBudgetAmount(
  budgets: CategoryBudget[],
  categoryId: string,
  monthKey: string,
): number | null {
  const specific = budgets.find(
    (b) => b.categoryId === categoryId && b.monthKey === monthKey,
  )
  if (specific) return specific.amount
  const fallback = budgets.find(
    (b) => b.categoryId === categoryId && b.monthKey === 'default',
  )
  return fallback ? fallback.amount : null
}

/** Parent limit = own budget + all subcategory budgets (mirrors spent rollup). */
export function rollupBudgetAmount(
  budgets: CategoryBudget[],
  categories: Category[],
  categoryId: string,
  monthKey: string,
): number | null {
  let sum = 0
  let hasAny = false
  for (const id of categoryGroupIds(categories, categoryId)) {
    const amount = resolveBudgetAmount(budgets, id, monthKey)
    if (amount == null) continue
    sum += amount
    hasAny = true
  }
  return hasAny ? sum : null
}
