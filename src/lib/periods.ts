import {
  addDays,
  addWeeks,
  format,
  parseISO,
  startOfWeek,
} from 'date-fns'
import type { BudgetPeriod } from '@/types'
import { shiftMonth, toMonthKey, todayISO } from './format'

export interface BudgetPeriodRange {
  key: string
  from: string
  to: string
  label: string
}

function lastDayOfMonth(monthKey: string) {
  const [y, m] = monthKey.split('-').map(Number)
  const last = new Date(y, m, 0).getDate()
  return `${monthKey}-${String(last).padStart(2, '0')}`
}

/** Resolve the budget period containing `anchorDate`. */
export function resolveBudgetPeriod(
  period: BudgetPeriod,
  periodAnchor: number,
  anchorDate = todayISO(),
): BudgetPeriodRange {
  if (period === 'monthly') {
    const monthKey = toMonthKey(anchorDate)
    const [y, m] = monthKey.split('-').map(Number)
    const anchor = Math.min(Math.max(periodAnchor || 1, 1), 28)
    const day = Number(anchorDate.slice(8, 10))
    let startY = y
    let startM = m
    if (day < anchor) {
      startM -= 1
      if (startM < 1) {
        startM = 12
        startY -= 1
      }
    }
    const fromMonth = `${startY}-${String(startM).padStart(2, '0')}`
    const from = `${fromMonth}-${String(anchor).padStart(2, '0')}`
    let endY = startY
    let endM = startM + 1
    if (endM > 12) {
      endM = 1
      endY += 1
    }
    const endMonth = `${endY}-${String(endM).padStart(2, '0')}`
    const toExclusive = `${endMonth}-${String(anchor).padStart(2, '0')}`
    const to = format(addDays(parseISO(toExclusive), -1), 'yyyy-MM-dd')
    const key = from
    const label =
      anchor === 1
        ? new Date(y, m - 1, 1).toLocaleDateString('en-US', {
            month: 'long',
            year: 'numeric',
          })
        : `${format(parseISO(from), 'd MMM')} – ${format(parseISO(to), 'd MMM yyyy')}`
    return { key, from, to, label }
  }

  // weekly / biweekly — periodAnchor: 0=Sun … 6=Sat; we use date-fns weekStartsOn Mon=1
  const weekStartsOn = (periodAnchor >= 0 && periodAnchor <= 6
    ? periodAnchor
    : 1) as 0 | 1 | 2 | 3 | 4 | 5 | 6
  const start = startOfWeek(parseISO(anchorDate), { weekStartsOn })
  if (period === 'biweekly') {
    // Align to epoch week pairs from a fixed Monday
    const epoch = parseISO('2024-01-01')
    const weeks = Math.floor(
      (start.getTime() - epoch.getTime()) / (7 * 86400000),
    )
    const aligned = addWeeks(epoch, weeks - (weeks % 2))
    const from = format(aligned, 'yyyy-MM-dd')
    const to = format(addDays(aligned, 13), 'yyyy-MM-dd')
    return {
      key: from,
      from,
      to,
      label: `${format(aligned, 'd MMM')} – ${format(addDays(aligned, 13), 'd MMM yyyy')}`,
    }
  }

  const from = format(start, 'yyyy-MM-dd')
  const to = format(addDays(start, 6), 'yyyy-MM-dd')
  return {
    key: from,
    from,
    to,
    label: `${format(start, 'd MMM')} – ${format(addDays(start, 6), 'd MMM')}`,
  }
}

export function shiftBudgetPeriod(
  period: BudgetPeriod,
  periodAnchor: number,
  currentFrom: string,
  delta: number,
): BudgetPeriodRange {
  if (period === 'monthly') {
    const monthKey = toMonthKey(currentFrom)
    const shifted = shiftMonth(monthKey, delta)
    // Use mid-month of shifted period for resolve
    return resolveBudgetPeriod(period, periodAnchor, `${shifted}-15`)
  }
  const days = period === 'biweekly' ? 14 : 7
  const next = format(
    addDays(parseISO(currentFrom), days * delta),
    'yyyy-MM-dd',
  )
  return resolveBudgetPeriod(period, periodAnchor, next)
}

export function periodKeyForMonthFallback(monthKey: string): string {
  return `${monthKey}-01`
}

export { lastDayOfMonth }
