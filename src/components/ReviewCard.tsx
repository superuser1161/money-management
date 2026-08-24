import { CheckCircle2, ClipboardCheck } from 'lucide-react'
import { formatMoney } from '@/lib/format'

interface ReviewCardProps {
  reviewedToday: boolean
  todayExpense: number
  todayIncome: number
  budgetWarnings: number
  onComplete: () => void
}

export function ReviewCard({
  reviewedToday,
  todayExpense,
  todayIncome,
  budgetWarnings,
  onComplete,
}: ReviewCardProps) {
  if (reviewedToday) {
    return (
      <section className="accounts-panel review-card is-done">
        <h2 className="section-title-with-icon">
          <CheckCircle2 size={18} strokeWidth={2} aria-hidden />
          Review complete
        </h2>
        <p className="more-copy">Nice — today’s money check is done.</p>
      </section>
    )
  }

  return (
    <section className="accounts-panel review-card">
      <h2 className="section-title-with-icon">
        <ClipboardCheck size={18} strokeWidth={2} aria-hidden />
        Today’s review
      </h2>
      <ul className="review-list">
        <li>
          <span>Income today</span>
          <strong>{formatMoney(todayIncome)}</strong>
        </li>
        <li>
          <span>Expenses today</span>
          <strong>{formatMoney(todayExpense)}</strong>
        </li>
        <li>
          <span>Budgets</span>
          <strong>
            {budgetWarnings > 0
              ? `${budgetWarnings} warning${budgetWarnings === 1 ? '' : 's'}`
              : 'Healthy'}
          </strong>
        </li>
      </ul>
      <button type="button" className="primary-btn" onClick={onComplete}>
        Mark reviewed
      </button>
    </section>
  )
}
