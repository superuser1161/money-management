import type { BudgetAccount, DebtPayoffMethod, DebtPlan } from '@/types'
import { isLiabilityKind } from '@/types'
import { createId } from './id'

export interface DebtProjectionRow {
  accountId: string
  name: string
  balance: number
  apr: number
  minimum: number
  order: number
  monthsToPayoff: number
}

export interface DebtProjection {
  method: DebtPayoffMethod
  rows: DebtProjectionRow[]
  totalMonths: number
  totalInterest: number
}

export function createDefaultDebtPlan(): DebtPlan {
  return {
    id: createId(),
    method: 'snowball',
    extraPayment: 0,
    minimums: {},
    updatedAt: new Date().toISOString(),
  }
}

/**
 * Simulate month-by-month payoff. Balances are amount owed.
 * Minimums default to max(interest+1% principal, small floor).
 */
export function projectDebtPayoff(
  debts: { account: BudgetAccount; balance: number }[],
  plan: DebtPlan,
  maxMonths = 600,
): DebtProjection {
  const liabilities = debts
    .filter(
      (d) =>
        isLiabilityKind(d.account.kind) && d.balance > 0.01,
    )
    .map((d) => ({
      accountId: d.account.id,
      name: d.account.name,
      balance: d.balance,
      apr: d.account.apr ?? 0,
      minimum:
        plan.minimums[d.account.id] ??
        Math.max(d.balance * 0.02, 10),
    }))

  const orderIds =
    plan.method === 'snowball'
      ? [...liabilities].sort((a, b) => a.balance - b.balance).map((d) => d.accountId)
      : [...liabilities]
          .sort((a, b) => b.apr - a.apr || a.balance - b.balance)
          .map((d) => d.accountId)

  const state = liabilities.map((d) => ({ ...d }))
  const payoffMonth = new Map<string, number>()
  let totalInterest = 0
  let month = 0

  while (month < maxMonths && state.some((d) => d.balance > 0.01)) {
    month++
    let extra = plan.extraPayment

    // Accrue interest
    for (const d of state) {
      if (d.balance <= 0) continue
      const interest = (d.balance * (d.apr / 100)) / 12
      d.balance += interest
      totalInterest += interest
    }

    // Minimums
    for (const d of state) {
      if (d.balance <= 0) continue
      const pay = Math.min(d.minimum, d.balance)
      d.balance -= pay
      if (d.balance <= 0.01) {
        d.balance = 0
        if (!payoffMonth.has(d.accountId)) payoffMonth.set(d.accountId, month)
        extra += d.minimum - pay
      }
    }

    // Extra toward focus debt
    for (const id of orderIds) {
      if (extra <= 0) break
      const d = state.find((x) => x.accountId === id)
      if (!d || d.balance <= 0) continue
      const pay = Math.min(extra, d.balance)
      d.balance -= pay
      extra -= pay
      if (d.balance <= 0.01) {
        d.balance = 0
        if (!payoffMonth.has(d.accountId)) payoffMonth.set(d.accountId, month)
      }
    }
  }

  const rows: DebtProjectionRow[] = orderIds.map((id, i) => {
    const src = liabilities.find((d) => d.accountId === id)!
    return {
      accountId: id,
      name: src.name,
      balance: src.balance,
      apr: src.apr,
      minimum: src.minimum,
      order: i + 1,
      monthsToPayoff: payoffMonth.get(id) ?? month,
    }
  })

  return {
    method: plan.method,
    rows,
    totalMonths: month,
    totalInterest,
  }
}
