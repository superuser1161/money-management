import {
  addDays,
  endOfWeek,
  endOfYear,
  format,
  parseISO,
  startOfWeek,
  startOfYear,
} from 'date-fns'
import type { BudgetAccount, Transaction } from '@/types'
import { isLiabilityKind } from '@/types'
import { shiftMonth, todayISO, toMonthKey } from './format'
import { transactionDeltaForAccount } from './ledger'

export type TimeRangePreset =
  | 'all'
  | 'today'
  | 'day'
  | 'week'
  | 'month'
  | 'year'
  | 'range'

export interface TimeRange {
  preset: TimeRangePreset
  /** Anchor ISO date for navigation (week / month / year / day) */
  anchorDate: string
  /** Selected day when preset is `day` */
  customDay?: string
  from?: string
  to?: string
}

export function defaultTimeRange(): TimeRange {
  return { preset: 'month', anchorDate: todayISO() }
}

function lastDayOfMonth(monthKey: string) {
  const [y, m] = monthKey.split('-').map(Number)
  const last = new Date(y, m, 0).getDate()
  return `${monthKey}-${String(last).padStart(2, '0')}`
}

/** YYYY-MM-DD only — ignores invalid / empty dates in balance math. */
function isISODate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
}

function nextDay(iso: string): string {
  return format(addDays(parseISO(iso), 1), 'yyyy-MM-dd')
}

export function resolveRangeBounds(range: TimeRange): { from: string; to: string } {
  const anchor = isISODate(range.anchorDate) ? range.anchorDate : todayISO()

  switch (range.preset) {
    case 'all':
      return { from: '0000-01-01', to: '9999-12-31' }
    case 'today': {
      const today = todayISO()
      return { from: today, to: today }
    }
    case 'day': {
      const day = isISODate(range.customDay) ? range.customDay : anchor
      return { from: day, to: day }
    }
    case 'week': {
      const start = startOfWeek(parseISO(anchor), { weekStartsOn: 1 })
      const end = endOfWeek(parseISO(anchor), { weekStartsOn: 1 })
      return {
        from: format(start, 'yyyy-MM-dd'),
        to: format(end, 'yyyy-MM-dd'),
      }
    }
    case 'month': {
      const monthKey = toMonthKey(anchor)
      return { from: `${monthKey}-01`, to: lastDayOfMonth(monthKey) }
    }
    case 'year': {
      const start = startOfYear(parseISO(anchor))
      const end = endOfYear(parseISO(anchor))
      return {
        from: format(start, 'yyyy-MM-dd'),
        to: format(end, 'yyyy-MM-dd'),
      }
    }
    case 'range': {
      const from = isISODate(range.from) ? range.from : anchor
      const to = isISODate(range.to) ? range.to : from
      return from <= to ? { from, to } : { from: to, to: from }
    }
    default:
      return { from: anchor, to: anchor }
  }
}

export function filterByTimeRange(
  items: Transaction[],
  range: TimeRange,
): Transaction[] {
  const { from, to } = resolveRangeBounds(range)
  return items.filter(
    (tx) => isISODate(tx.date) && tx.date >= from && tx.date <= to,
  )
}

export function shiftTimeRange(range: TimeRange, delta: number): TimeRange {
  if (range.preset === 'all') return range

  const anchor = parseISO(
    isISODate(range.anchorDate) ? range.anchorDate : todayISO(),
  )

  switch (range.preset) {
    case 'today':
      return {
        ...range,
        anchorDate: format(addDays(parseISO(todayISO()), delta), 'yyyy-MM-dd'),
      }
    case 'day': {
      const base = parseISO(
        isISODate(range.customDay) ? range.customDay : range.anchorDate,
      )
      const next = format(addDays(base, delta), 'yyyy-MM-dd')
      return { ...range, anchorDate: next, customDay: next }
    }
    case 'week':
      return {
        ...range,
        anchorDate: format(addDays(anchor, delta * 7), 'yyyy-MM-dd'),
      }
    case 'month': {
      const monthKey = toMonthKey(anchor)
      const shifted = shiftMonth(monthKey, delta)
      return { ...range, anchorDate: `${shifted}-01` }
    }
    case 'year': {
      const y = anchor.getFullYear() + delta
      return { ...range, anchorDate: `${y}-01-01` }
    }
    case 'range': {
      if (!isISODate(range.from) || !isISODate(range.to)) return range
      const from = parseISO(range.from)
      const to = parseISO(range.to)
      const days = Math.round((to.getTime() - from.getTime()) / 86400000) + 1
      const shift = days * delta
      return {
        ...range,
        from: format(addDays(from, shift), 'yyyy-MM-dd'),
        to: format(addDays(to, shift), 'yyyy-MM-dd'),
        anchorDate: format(addDays(from, shift), 'yyyy-MM-dd'),
      }
    }
    default:
      return range
  }
}

/**
 * Cash impact of one transaction on one account (or all accounts combined).
 * Matches ledger.accountBalance — source of truth for ledger math.
 */
export function transactionDelta(
  tx: Transaction,
  activeAccountId: string | 'all',
  accounts: BudgetAccount[] = [],
): number {
  if (!isISODate(tx.date) || !(tx.amount > 0)) return 0

  if (activeAccountId === 'all') {
    if (tx.type === 'transfer') return 0
    if (tx.type === 'income') return tx.amount
    if (tx.type === 'expense') return -tx.amount
    if (tx.type === 'adjustment') {
      return tx.adjustmentDirection === 'decrease' ? -tx.amount : tx.amount
    }
    return 0
  }

  const account = accounts.find((a) => a.id === activeAccountId)
  if (account) return transactionDeltaForAccount(tx, account)

  // Fallback without account metadata
  if (tx.type === 'transfer') {
    if (tx.transferAccountId === activeAccountId) {
      return tx.transferAmountTo ?? tx.amount
    }
    if (tx.accountId === activeAccountId) return -tx.amount
    return 0
  }
  if (tx.accountId !== activeAccountId) return 0
  if (tx.type === 'income') return tx.amount
  if (tx.type === 'expense') return -tx.amount
  if (tx.type === 'adjustment') {
    return tx.adjustmentDirection === 'decrease' ? -tx.amount : tx.amount
  }
  return 0
}

function openingBase(
  accounts: BudgetAccount[],
  activeAccountId: string | 'all',
): number {
  if (activeAccountId === 'all') {
    return accounts.reduce((sum, a) => {
      const open = a.openingBalance || 0
      return sum + (isLiabilityKind(a.kind) ? -Math.abs(open) : open)
    }, 0)
  }
  return accounts.find((a) => a.id === activeAccountId)?.openingBalance ?? 0
}

/**
 * Ledger balance after every transaction with date < asOfExclusive.
 * For activeAccountId === 'all', returns net worth (assets − liabilities).
 */
export function balanceAsOf(
  accounts: BudgetAccount[],
  transactions: Transaction[],
  activeAccountId: string | 'all',
  asOfExclusive: string,
): number {
  if (activeAccountId === 'all') {
    let total = 0
    for (const account of accounts) {
      let bal = account.openingBalance || 0
      for (const tx of transactions) {
        if (!isISODate(tx.date) || tx.date >= asOfExclusive) continue
        bal += transactionDeltaForAccount(tx, account)
      }
      total += isLiabilityKind(account.kind) ? -Math.abs(bal) : bal
    }
    return total
  }

  let balance = openingBase(accounts, activeAccountId)
  for (const tx of transactions) {
    if (!isISODate(tx.date) || tx.date >= asOfExclusive) continue
    balance += transactionDelta(tx, activeAccountId, accounts)
  }
  return balance
}

export function computePeriodBalances(
  accounts: BudgetAccount[],
  transactions: Transaction[],
  activeAccountId: string | 'all',
  range: TimeRange,
): { opening: number; closing: number; net: number; from: string; to: string } {
  const { from, to } = resolveRangeBounds(range)

  // Opening = balance at the beginning of `from` (before that day's activity)
  const opening = balanceAsOf(accounts, transactions, activeAccountId, from)
  // Closing = balance at the end of `to` (after that day's activity)
  const closing = balanceAsOf(
    accounts,
    transactions,
    activeAccountId,
    nextDay(to),
  )

  return {
    opening,
    closing,
    net: closing - opening,
    from,
    to,
  }
}

export function timeRangePeriodLabel(range: TimeRange): string {
  const anchor = isISODate(range.anchorDate) ? range.anchorDate : todayISO()
  const { from, to } = resolveRangeBounds(range)

  switch (range.preset) {
    case 'all':
      return 'All time'
    case 'today':
      return format(parseISO(todayISO()), 'd MMMM')
    case 'day':
      return format(
        parseISO(isISODate(range.customDay) ? range.customDay : anchor),
        'd MMMM yyyy',
      )
    case 'week': {
      const start = parseISO(from)
      const end = parseISO(to)
      const sameMonth = start.getMonth() === end.getMonth()
      if (sameMonth) {
        return `${format(start, 'd')} – ${format(end, 'd MMMM')}`
      }
      return `${format(start, 'd MMM')} – ${format(end, 'd MMM')}`
    }
    case 'month':
      return format(parseISO(`${toMonthKey(anchor)}-01`), 'MMMM yyyy')
    case 'year':
      return format(parseISO(anchor), 'yyyy')
    case 'range':
      return `${format(parseISO(from), 'd MMM')} – ${format(parseISO(to), 'd MMM yyyy')}`
    default:
      return 'Period'
  }
}

export function timeRangeOptionHint(
  preset: TimeRangePreset,
  anchorDate = todayISO(),
): string {
  const range: TimeRange = { preset, anchorDate, customDay: anchorDate }
  const { from, to } = resolveRangeBounds(range)

  switch (preset) {
    case 'all':
      return 'All time'
    case 'today':
      return format(parseISO(todayISO()), 'd MMMM')
    case 'day':
      return 'Pick a date'
    case 'week':
      return timeRangePeriodLabel({ preset: 'week', anchorDate })
    case 'month':
      return format(parseISO(`${toMonthKey(anchorDate)}-01`), 'MMMM yyyy')
    case 'year':
      return `${format(parseISO(anchorDate), 'yyyy')} year`
    case 'range':
      return `${format(parseISO(from), 'd MMM')} – ${format(parseISO(to), 'd MMM')}`
    default:
      return ''
  }
}

export function timeRangeNavEnabled(preset: TimeRangePreset) {
  return preset !== 'all' && preset !== 'today'
}
