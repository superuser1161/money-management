import { useMemo } from 'react'
import { CalendarDays } from 'lucide-react'
import { formatMoney, formatMonthLabel } from '@/lib/format'
import type { RecurringRule, Transaction } from '@/types'

interface CashflowCalendarProps {
  monthKey: string
  transactions: Transaction[]
  recurring: RecurringRule[]
}

function daysInMonth(monthKey: string) {
  const [y, m] = monthKey.split('-').map(Number)
  return new Date(y, m, 0).getDate()
}

function startWeekday(monthKey: string) {
  const [y, m] = monthKey.split('-').map(Number)
  return new Date(y, m - 1, 1).getDay()
}

export function CashflowCalendar({
  monthKey,
  transactions,
  recurring,
}: CashflowCalendarProps) {
  const days = daysInMonth(monthKey)
  const offset = startWeekday(monthKey)

  const byDay = useMemo(() => {
    const map = new Map<number, { income: number; expense: number; transfer: number }>()
    for (const tx of transactions) {
      if (!tx.date.startsWith(monthKey)) continue
      const day = Number(tx.date.slice(8, 10))
      const cur = map.get(day) ?? { income: 0, expense: 0, transfer: 0 }
      if (tx.type === 'income') cur.income += tx.amount
      else if (tx.type === 'expense') cur.expense += tx.amount
      else cur.transfer += tx.amount
      map.set(day, cur)
    }
    return map
  }, [transactions, monthKey])

  const dueDays = useMemo(() => {
    const set = new Set<number>()
    for (const rule of recurring) {
      if (!rule.active) continue
      if (rule.nextDate.startsWith(monthKey)) {
        set.add(Number(rule.nextDate.slice(8, 10)))
      }
    }
    return set
  }, [recurring, monthKey])

  return (
    <section className="accounts-panel cashflow-panel">
      <h2 className="section-title-with-icon">
        <CalendarDays size={18} strokeWidth={2} aria-hidden />
        Cashflow · {formatMonthLabel(monthKey)}
      </h2>
      <div className="cashflow-weekdays" aria-hidden>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <span key={`${d}-${i}`}>{d}</span>
        ))}
      </div>
      <div className="cashflow-grid">
        {Array.from({ length: offset }, (_, i) => (
          <span key={`pad-${i}`} className="cashflow-day is-empty" />
        ))}
        {Array.from({ length: days }, (_, i) => {
          const day = i + 1
          const stats = byDay.get(day)
          const hasIncome = (stats?.income ?? 0) > 0
          const hasExpense = (stats?.expense ?? 0) > 0
          const hasDue = dueDays.has(day)
          return (
            <div
              key={day}
              className={`cashflow-day ${hasIncome || hasExpense || hasDue ? 'has-activity' : ''}`}
              title={
                stats
                  ? `In ${formatMoney(stats.income)} · Out ${formatMoney(stats.expense)}`
                  : hasDue
                    ? 'Recurring due'
                    : undefined
              }
            >
              <span className="cashflow-num">{day}</span>
              <span className="cashflow-dots">
                {hasIncome && <i className="dot income" />}
                {hasExpense && <i className="dot expense" />}
                {hasDue && <i className="dot due" />}
              </span>
            </div>
          )
        })}
      </div>
      <div className="cashflow-legend">
        <span><i className="dot income" /> Income</span>
        <span><i className="dot expense" /> Expense</span>
        <span><i className="dot due" /> Recurring due</span>
      </div>
    </section>
  )
}
