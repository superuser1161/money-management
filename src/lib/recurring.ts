import type { RecurringRule, Transaction } from '@/types'
import { todayISO } from './format'
import { createId } from './id'

function addDays(iso: string, days: number) {
  const d = new Date(iso + 'T00:00:00')
  d.setDate(d.getDate() + days)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function pad2(n: number) {
  return String(n).padStart(2, '0')
}

function addMonths(iso: string, months: number) {
  const d = new Date(iso + 'T00:00:00')
  const day = d.getDate()
  d.setMonth(d.getMonth() + months)
  // Clamp day for shorter months
  if (d.getDate() !== day) d.setDate(0)
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

export function formatRecurringFrequency(
  rule: Pick<RecurringRule, 'frequency' | 'intervalDays'>,
): string {
  switch (rule.frequency) {
    case 'weekly':
      return 'weekly'
    case 'yearly':
      return 'yearly'
    case 'custom': {
      const n = Math.max(1, rule.intervalDays ?? 1)
      return n === 1 ? 'every day' : `every ${n} days`
    }
    default:
      return 'monthly'
  }
}

export function advanceRecurringDate(
  rule: Pick<
    RecurringRule,
    'frequency' | 'nextDate' | 'dayOfMonth' | 'dayOfWeek' | 'intervalDays'
  >,
): string {
  if (rule.frequency === 'weekly') {
    return addDays(rule.nextDate, 7)
  }
  if (rule.frequency === 'yearly') {
    const base = addMonths(rule.nextDate, 12)
    if (rule.dayOfMonth) {
      const [y, m] = base.split('-').map(Number)
      const lastDay = new Date(y, m, 0).getDate()
      const day = Math.min(rule.dayOfMonth, lastDay)
      return `${y}-${pad2(m)}-${pad2(day)}`
    }
    return base
  }
  if (rule.frequency === 'custom') {
    return addDays(rule.nextDate, Math.max(1, rule.intervalDays ?? 1))
  }
  const base = addMonths(rule.nextDate, 1)
  if (rule.dayOfMonth) {
    const [y, m] = base.split('-').map(Number)
    const lastDay = new Date(y, m, 0).getDate()
    const day = Math.min(rule.dayOfMonth, lastDay)
    return `${y}-${pad2(m)}-${pad2(day)}`
  }
  return base
}

/** Active recurring due/overdue, or coming up within `withinDays`. */
export function buildDueBills(
  rules: RecurringRule[],
  today: string = todayISO(),
  withinDays = 7,
): Array<{
  id: string
  rule: RecurringRule
  overdue: boolean
}> {
  const horizon = addDays(today, withinDays)
  return rules
    .filter((r) => r.active && r.nextDate <= horizon)
    .map((rule) => ({
      id: rule.id,
      rule,
      overdue: rule.nextDate < today,
    }))
    .sort((a, b) => a.rule.nextDate.localeCompare(b.rule.nextDate))
}

function alreadyPosted(
  transactions: Transaction[],
  ruleId: string,
  date: string,
) {
  return transactions.some(
    (tx) => tx.recurringId === ruleId && tx.date === date,
  )
}

function countPosted(transactions: Transaction[], ruleId: string) {
  return transactions.filter((tx) => tx.recurringId === ruleId).length
}

function atOrPastEnd(rule: RecurringRule, posted: number) {
  return Boolean(rule.endAfterCount && rule.endAfterCount > 0 && posted >= rule.endAfterCount)
}

/** Materialize due recurring rules up to today (inclusive). */
export function applyDueRecurring(
  rules: RecurringRule[],
  transactions: Transaction[],
  today = todayISO(),
): { rules: RecurringRule[]; transactions: Transaction[]; created: number } {
  let nextRules = [...rules]
  let nextTx = [...transactions]
  let created = 0

  nextRules = nextRules.map((rule) => {
    if (!rule.active) return rule
    if (atOrPastEnd(rule, countPosted(nextTx, rule.id))) {
      return { ...rule, active: false }
    }

    let cursor = { ...rule }
    // Safety cap per rule
    for (let i = 0; i < 36; i++) {
      if (!cursor.active) break
      if (cursor.nextDate > today) break
      if (atOrPastEnd(cursor, countPosted(nextTx, cursor.id))) {
        cursor = { ...cursor, active: false }
        break
      }
      if (!alreadyPosted(nextTx, cursor.id, cursor.nextDate)) {
        nextTx = [
          {
            id: createId(),
            accountId: cursor.accountId,
            categoryId: cursor.categoryId,
            type: cursor.type,
            amount: cursor.amount,
            note: cursor.note || 'Recurring',
            payee: cursor.payee,
            date: cursor.nextDate,
            recurringId: cursor.id,
          },
          ...nextTx,
        ]
        created += 1
      }
      const nextDate = advanceRecurringDate(cursor)
      if (atOrPastEnd(cursor, countPosted(nextTx, cursor.id))) {
        cursor = { ...cursor, nextDate, active: false }
        break
      }
      cursor = { ...cursor, nextDate }
    }
    return cursor
  })

  return { rules: nextRules, transactions: nextTx, created }
}
