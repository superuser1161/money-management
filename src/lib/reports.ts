import { formatCategoryLabel } from '@/lib/categories'
import { shiftMonth, toMonthKey } from '@/lib/format'
import { balanceAsOf } from '@/lib/timeRange'
import { transactionCategoryAmounts } from '@/types'
import type { BudgetAccount, Category, Transaction } from '@/types'

export function monthLabel(key: string) {
  const [y, m] = key.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, {
    month: 'short',
    year: 'numeric',
  })
}

function lastDayExclusive(monthKey: string): string {
  const next = shiftMonth(monthKey, 1)
  return `${next}-01`
}

export interface MonthlyCashflow {
  key: string
  income: number
  expense: number
  net: number
}

export function buildMonthlyCashflow(
  transactions: Transaction[],
  monthKey: string,
  monthsBack = 5,
): MonthlyCashflow[] {
  const months = Array.from({ length: monthsBack + 1 }, (_, i) =>
    shiftMonth(monthKey, -monthsBack + i),
  )
  return months.map((key) => {
    const monthTx = transactions.filter((t) => toMonthKey(t.date) === key)
    const income = monthTx
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0)
    const expense = monthTx
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0)
    return { key, income, expense, net: income - expense }
  })
}

export interface CategoryTrendSeries {
  categoryId: string
  name: string
  values: number[]
}

export function buildCategoryTrends(
  transactions: Transaction[],
  categories: Category[],
  monthKey: string,
  monthsBack = 5,
  topN = 4,
): { months: string[]; series: CategoryTrendSeries[] } {
  const months = Array.from({ length: monthsBack + 1 }, (_, i) =>
    shiftMonth(monthKey, -monthsBack + i),
  )

  const totals = new Map<string, number>()
  const byMonth = new Map<string, Map<string, number>>()

  for (const key of months) {
    byMonth.set(key, new Map())
  }

  for (const tx of transactions) {
    if (tx.type !== 'expense') continue
    const key = toMonthKey(tx.date)
    const monthMap = byMonth.get(key)
    if (!monthMap) continue
    for (const part of transactionCategoryAmounts(tx)) {
      monthMap.set(
        part.categoryId,
        (monthMap.get(part.categoryId) ?? 0) + part.amount,
      )
      totals.set(
        part.categoryId,
        (totals.get(part.categoryId) ?? 0) + part.amount,
      )
    }
  }

  const topIds = [...totals.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, topN)
    .map(([id]) => id)

  const series = topIds.map((categoryId) => ({
    categoryId,
    name: formatCategoryLabel(categories, categoryId),
    values: months.map((key) => byMonth.get(key)?.get(categoryId) ?? 0),
  }))

  return { months, series }
}

export interface PeriodCompare {
  current: MonthlyCashflow
  previous: MonthlyCashflow
  incomeDelta: number
  expenseDelta: number
  netDelta: number
}

export function buildPeriodCompare(
  transactions: Transaction[],
  monthKey: string,
): PeriodCompare {
  const prevKey = shiftMonth(monthKey, -1)
  const rows = buildMonthlyCashflow(transactions, monthKey, 1)
  const previous = rows.find((r) => r.key === prevKey) ?? {
    key: prevKey,
    income: 0,
    expense: 0,
    net: 0,
  }
  const current = rows.find((r) => r.key === monthKey) ?? {
    key: monthKey,
    income: 0,
    expense: 0,
    net: 0,
  }
  return {
    current,
    previous,
    incomeDelta: current.income - previous.income,
    expenseDelta: current.expense - previous.expense,
    netDelta: current.net - previous.net,
  }
}

export interface NetWorthPoint {
  key: string
  balance: number
}

export function buildNetWorthSeries(
  accounts: BudgetAccount[],
  transactions: Transaction[],
  monthKey: string,
  monthsBack = 11,
): NetWorthPoint[] {
  const included = accounts.filter((a) => a.includeInOverall !== false)
  const months = Array.from({ length: monthsBack + 1 }, (_, i) =>
    shiftMonth(monthKey, -monthsBack + i),
  )
  return months.map((key) => ({
    key,
    balance: balanceAsOf(included, transactions, 'all', lastDayExclusive(key)),
  }))
}

export interface MerchantSpend {
  payee: string
  amount: number
  count: number
}

export function buildMerchantRanking(
  transactions: Transaction[],
  from: string,
  to: string,
  topN = 10,
): MerchantSpend[] {
  const map = new Map<string, { amount: number; count: number }>()
  for (const tx of transactions) {
    if (tx.type !== 'expense') continue
    if (tx.date < from || tx.date > to) continue
    const payee = (tx.payee || '').trim() || '(No payee)'
    const cur = map.get(payee) ?? { amount: 0, count: 0 }
    cur.amount += tx.amount
    cur.count += 1
    map.set(payee, cur)
  }
  return [...map.entries()]
    .map(([payee, v]) => ({ payee, amount: v.amount, count: v.count }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, topN)
}

export function buildTaxRelevantSpend(
  transactions: Transaction[],
  categories: Category[],
  from: string,
  to: string,
): { categoryId: string; name: string; amount: number }[] {
  const taxIds = new Set(
    categories.filter((c) => c.taxRelevant).map((c) => c.id),
  )
  const map = new Map<string, number>()
  for (const tx of transactions) {
    if (tx.type !== 'expense') continue
    if (tx.date < from || tx.date > to) continue
    for (const part of transactionCategoryAmounts(tx)) {
      if (!taxIds.has(part.categoryId)) continue
      map.set(
        part.categoryId,
        (map.get(part.categoryId) ?? 0) + part.amount,
      )
    }
  }
  return [...map.entries()]
    .map(([categoryId, amount]) => ({
      categoryId,
      name: formatCategoryLabel(categories, categoryId),
      amount,
    }))
    .sort((a, b) => b.amount - a.amount)
}
