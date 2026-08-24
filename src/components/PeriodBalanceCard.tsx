import { format, parseISO } from 'date-fns'
import { formatMoney } from '@/lib/format'

interface PeriodBalanceCardProps {
  opening: number
  closing: number
  net: number
  from: string
  to: string
  hidden?: boolean
}

function formatBound(iso: string) {
  if (iso <= '0000-01-01' || iso >= '9999-12-31') return null
  return format(parseISO(iso), 'd MMM yyyy')
}

export function PeriodBalanceCard({
  opening,
  closing,
  net,
  from,
  to,
  hidden = false,
}: PeriodBalanceCardProps) {
  const display = (value: number) => (hidden ? '••••••' : formatMoney(value))
  const openingDate = formatBound(from)
  const closingDate = formatBound(to)
  const netPrefix = net > 0 ? '+' : net < 0 ? '−' : ''
  const netClass = net > 0 ? 'is-positive' : net < 0 ? 'is-negative' : ''

  return (
    <section className="period-balance-card" aria-label="Period balances">
      <div className="period-balance-item">
        <span className="period-balance-label">
          Opening
          {openingDate ? (
            <span className="period-balance-date">start of {openingDate}</span>
          ) : (
            <span className="period-balance-date">before first entry</span>
          )}
        </span>
        <span
          className={`period-balance-value ${opening >= 0 ? 'is-positive' : 'is-negative'}`}
        >
          {display(opening)}
        </span>
      </div>
      <div className="period-balance-item">
        <span className="period-balance-label">
          Closing
          {closingDate ? (
            <span className="period-balance-date">end of {closingDate}</span>
          ) : (
            <span className="period-balance-date">current</span>
          )}
        </span>
        <span
          className={`period-balance-value ${closing >= 0 ? 'is-positive' : 'is-negative'}`}
        >
          {display(closing)}
        </span>
      </div>
      <div className={`period-balance-item is-net ${netClass}`}>
        <span className="period-balance-label">
          Net this period
          <span className="period-balance-date">closing − opening</span>
        </span>
        <span className={`period-balance-value ${netClass}`}>
          {hidden
            ? '••••••'
            : `${netPrefix}${formatMoney(Math.abs(net))}`}
        </span>
      </div>
    </section>
  )
}
