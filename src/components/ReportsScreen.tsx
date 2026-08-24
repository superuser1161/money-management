import { ArrowLeft } from 'lucide-react'
import { useMemo } from 'react'
import { formatCategoryLabel } from '@/lib/categories'
import { getChartColors } from '@/lib/chartColors'
import { formatMoney, toMonthKey } from '@/lib/format'
import {
  buildCategoryTrends,
  buildMerchantRanking,
  buildMonthlyCashflow,
  buildNetWorthSeries,
  buildPeriodCompare,
  buildTaxRelevantSpend,
  monthLabel,
} from '@/lib/reports'
import { transactionCategoryAmounts } from '@/types'
import type { BudgetAccount, Category, Transaction } from '@/types'

interface ReportsScreenProps {
  transactions: Transaction[]
  categories: Category[]
  accounts: BudgetAccount[]
  monthKey: string
  hidden?: boolean
  currency?: string
  onBack?: () => void
}

function deltaLabel(value: number, hidden: boolean, currency: string) {
  if (hidden) return '••••'
  const sign = value > 0 ? '+' : value < 0 ? '−' : ''
  return `${sign}${formatMoney(Math.abs(value), currency)}`
}

export function ReportsScreen({
  transactions,
  categories,
  accounts,
  monthKey,
  hidden = false,
  currency = 'MMK',
  onBack,
}: ReportsScreenProps) {
  const colors = useMemo(() => getChartColors(), [])

  const monthly = useMemo(
    () => buildMonthlyCashflow(transactions, monthKey, 5),
    [transactions, monthKey],
  )

  const maxBar = Math.max(1, ...monthly.flatMap((m) => [m.income, m.expense]))

  const currentExpenses = useMemo(() => {
    const map = new Map<string, number>()
    for (const tx of transactions) {
      if (tx.type !== 'expense' || toMonthKey(tx.date) !== monthKey) continue
      for (const part of transactionCategoryAmounts(tx)) {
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
      .slice(0, 8)
  }, [transactions, categories, monthKey])

  const totalExpense = currentExpenses.reduce((s, r) => s + r.amount, 0)
  const current = monthly.find((m) => m.key === monthKey)

  const compare = useMemo(
    () => buildPeriodCompare(transactions, monthKey),
    [transactions, monthKey],
  )

  const trends = useMemo(
    () => buildCategoryTrends(transactions, categories, monthKey, 5, 4),
    [transactions, categories, monthKey],
  )

  const trendMax = Math.max(
    1,
    ...trends.series.flatMap((s) => s.values),
  )

  const from = `${monthKey}-01`
  const toMonth = monthKey
  const [y, m] = toMonth.split('-').map(Number)
  const last = new Date(y, m, 0).getDate()
  const to = `${monthKey}-${String(last).padStart(2, '0')}`

  const merchants = useMemo(
    () => buildMerchantRanking(transactions, from, to, 10),
    [transactions, from, to],
  )

  const taxRows = useMemo(
    () => buildTaxRelevantSpend(transactions, categories, from, to),
    [transactions, categories, from, to],
  )

  const netWorth = useMemo(
    () => buildNetWorthSeries(accounts, transactions, monthKey, 11),
    [accounts, transactions, monthKey],
  )

  const netMax = Math.max(1, ...netWorth.map((p) => Math.abs(p.balance)))
  const netMin = Math.min(0, ...netWorth.map((p) => p.balance))
  const netSpan = Math.max(1, netMax - netMin)

  return (
    <div className="reports-screen">
      <div className="reports-page-head">
        {onBack && (
          <button type="button" className="manage-btn" onClick={onBack}>
            <ArrowLeft size={14} strokeWidth={2.25} aria-hidden />
            Plan
          </button>
        )}
        <div className="reports-page-title-row">
          <div className="reports-page-intro page-intro">
            <h2 className="page-title">Reports</h2>
            <p className="page-subtitle">
              Cashflow, merchants, category trends, and net worth.
            </p>
          </div>
          <button
            type="button"
            className="manage-btn print-hide"
            onClick={() => window.print()}
          >
            Print / PDF
          </button>
        </div>
      </div>

      <section className="accounts-panel">
        <div className="list-head">
          <h2>Compare · {monthLabel(monthKey)} vs prior</h2>
        </div>
        <div className="report-compare-grid">
          <div className="report-compare-card">
            <span className="report-compare-label">Income</span>
            <strong>
              {hidden ? '••••' : formatMoney(compare.current.income, currency)}
            </strong>
            <span
              className={`report-compare-delta ${compare.incomeDelta >= 0 ? 'income' : 'expense'}`}
            >
              {deltaLabel(compare.incomeDelta, hidden, currency)}
            </span>
          </div>
          <div className="report-compare-card">
            <span className="report-compare-label">Expense</span>
            <strong>
              {hidden ? '••••' : formatMoney(compare.current.expense, currency)}
            </strong>
            <span
              className={`report-compare-delta ${compare.expenseDelta <= 0 ? 'income' : 'expense'}`}
            >
              {deltaLabel(compare.expenseDelta, hidden, currency)}
            </span>
          </div>
          <div className="report-compare-card">
            <span className="report-compare-label">Net</span>
            <strong>
              {hidden ? '••••' : formatMoney(compare.current.net, currency)}
            </strong>
            <span
              className={`report-compare-delta ${compare.netDelta >= 0 ? 'income' : 'expense'}`}
            >
              {deltaLabel(compare.netDelta, hidden, currency)}
            </span>
          </div>
        </div>
        <p className="report-summary">
          Prior month ({monthLabel(compare.previous.key)}):{' '}
          {hidden
            ? '••••'
            : `${formatMoney(compare.previous.income, currency)} in · ${formatMoney(compare.previous.expense, currency)} out`}
        </p>
      </section>

      <section className="accounts-panel">
        <div className="list-head">
          <h2>Cashflow · 6 months</h2>
        </div>
        <div className="report-bars">
          {monthly.map((m) => (
            <div key={m.key} className="report-bar-col">
              <div className="report-bar-pair" aria-hidden>
                <span
                  className="report-bar income"
                  style={{ height: `${(m.income / maxBar) * 100}%` }}
                />
                <span
                  className="report-bar expense"
                  style={{ height: `${(m.expense / maxBar) * 100}%` }}
                />
              </div>
              <span className="report-bar-label">{monthLabel(m.key)}</span>
            </div>
          ))}
        </div>
        <div className="report-legend">
          <span>
            <i style={{ background: 'var(--income)' }} /> Income
          </span>
          <span>
            <i style={{ background: 'var(--expense)' }} /> Expense
          </span>
        </div>
        {current && (
          <p className="report-summary">
            {monthLabel(monthKey)}:{' '}
            {hidden
              ? '••••'
              : `${formatMoney(current.income, currency)} in · ${formatMoney(current.expense, currency)} out · net ${formatMoney(current.net, currency)}`}
          </p>
        )}
      </section>

      <section className="accounts-panel">
        <div className="list-head">
          <h2>Category trends · 6 months</h2>
        </div>
        {trends.series.length === 0 ? (
          <div className="empty-inline">
            <strong>Not enough history yet</strong>
            <span>Keep logging expenses to unlock category trends.</span>
          </div>
        ) : (
          <>
            <div className="report-trend-legend">
              {trends.series.map((s, i) => (
                <span key={s.categoryId}>
                  <i style={{ background: colors[i % colors.length] }} />
                  {s.name}
                </span>
              ))}
            </div>
            <div className="report-bars report-trend-bars">
              {trends.months.map((key, mi) => (
                <div key={key} className="report-bar-col">
                  <div className="report-trend-stack" aria-hidden>
                    {trends.series.map((s, si) => (
                      <span
                        key={s.categoryId}
                        className="report-trend-seg"
                        style={{
                          height: `${(s.values[mi] / trendMax) * 100}%`,
                          background: colors[si % colors.length],
                        }}
                        title={`${s.name}: ${formatMoney(s.values[mi], currency)}`}
                      />
                    ))}
                  </div>
                  <span className="report-bar-label">{monthLabel(key)}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      <section className="accounts-panel">
        <div className="list-head">
          <h2>Net worth · 12 months</h2>
        </div>
        <div className="report-bars report-net-bars">
          {netWorth.map((p) => {
            const h = ((p.balance - netMin) / netSpan) * 100
            return (
              <div key={p.key} className="report-bar-col">
                <div className="report-net-track" aria-hidden>
                  <span
                    className={`report-bar net ${p.balance >= 0 ? 'income' : 'expense'}`}
                    style={{ height: `${Math.max(4, h)}%` }}
                  />
                </div>
                <span className="report-bar-label">{monthLabel(p.key)}</span>
              </div>
            )
          })}
        </div>
        <p className="report-summary">
          End of {monthLabel(monthKey)}:{' '}
          {hidden
            ? '••••'
            : formatMoney(netWorth[netWorth.length - 1]?.balance ?? 0, currency)}
        </p>
      </section>

      <section className="accounts-panel">
        <div className="list-head">
          <h2>Top categories · {monthLabel(monthKey)}</h2>
        </div>
        {currentExpenses.length === 0 ? (
          <div className="empty-inline">
            <strong>No expenses this month</strong>
            <span>Rankings will show once you add spending.</span>
          </div>
        ) : (
          <ul className="report-rank-list">
            {currentExpenses.map((row, i) => {
              const pct = totalExpense > 0 ? (row.amount / totalExpense) * 100 : 0
              return (
                <li key={row.categoryId} className="report-rank-row">
                  <span
                    className="report-rank-swatch"
                    style={{ background: colors[i % colors.length] }}
                    aria-hidden
                  />
                  <span className="report-rank-name">{row.name}</span>
                  <span className="report-rank-pct">{Math.round(pct)}%</span>
                  <span className="report-rank-amount">
                    {hidden ? '••••' : formatMoney(row.amount, currency)}
                  </span>
                  <span className="report-rank-bar" aria-hidden>
                    <span
                      style={{
                        width: `${pct}%`,
                        background: colors[i % colors.length],
                      }}
                    />
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className="accounts-panel">
        <div className="list-head">
          <h2>Top merchants · {monthLabel(monthKey)}</h2>
        </div>
        {merchants.length === 0 ? (
          <div className="empty-inline">
            <strong>No payees yet</strong>
            <span>Add a payee on expenses to unlock merchant rankings.</span>
          </div>
        ) : (
          <ul className="report-rank-list">
            {merchants.map((row, i) => (
              <li key={row.payee} className="report-rank-row">
                <span
                  className="report-rank-swatch"
                  style={{ background: colors[i % colors.length] }}
                  aria-hidden
                />
                <span className="report-rank-name">{row.payee}</span>
                <span className="report-rank-pct">{row.count}×</span>
                <span className="report-rank-amount">
                  {hidden ? '••••' : formatMoney(row.amount, currency)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {taxRows.length > 0 ? (
        <section className="accounts-panel">
          <div className="list-head">
            <h2>Tax-relevant · {monthLabel(monthKey)}</h2>
          </div>
          <ul className="report-rank-list">
            {taxRows.map((row) => (
              <li key={row.categoryId} className="report-rank-row">
                <span className="report-rank-name">{row.name}</span>
                <span className="report-rank-amount">
                  {hidden ? '••••' : formatMoney(row.amount, currency)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}