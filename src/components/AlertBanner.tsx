import { AlertTriangle, Bell } from 'lucide-react'
import type { Insight } from '@/lib/insights'
import { formatCategoryLabel } from '@/lib/categories'
import type { Category, RecurringRule } from '@/types'

export interface DueBill {
  id: string
  label: string
  amount: number
  nextDate: string
  overdue: boolean
  dueToday: boolean
}

interface AlertBannerProps {
  budgetInsights: Insight[]
  dueBills: DueBill[]
  compact?: boolean
  onOpenPlan?: () => void
}

export function AlertBanner({
  budgetInsights,
  dueBills,
  compact = false,
  onOpenPlan,
}: AlertBannerProps) {
  if (budgetInsights.length === 0 && dueBills.length === 0) return null

  return (
    <section
      className={`alert-banner ${compact ? 'is-compact' : ''}`}
      aria-live="polite"
    >
      <div className="alert-banner-head">
        <Bell size={16} strokeWidth={2} aria-hidden />
        <strong>Needs attention</strong>
        {onOpenPlan && (
          <button type="button" className="text-btn" onClick={onOpenPlan}>
            Plan
          </button>
        )}
      </div>
      <ul className="alert-banner-list">
        {budgetInsights.slice(0, compact ? 2 : 4).map((insight) => (
          <li key={insight.id}>
            <AlertTriangle size={14} strokeWidth={2} aria-hidden />
            <span>
              <strong>{insight.title}</strong>
              {!compact && <> — {insight.detail}</>}
            </span>
          </li>
        ))}
        {dueBills.slice(0, compact ? 2 : 4).map((bill) => {
          const when = bill.overdue
            ? 'Overdue'
            : bill.dueToday
              ? 'Due today'
              : `Due ${bill.nextDate}`
          return (
            <li key={bill.id}>
              <AlertTriangle size={14} strokeWidth={2} aria-hidden />
              <span>
                <strong>
                  {when}: {bill.label}
                </strong>
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export function formatDueBillLabel(
  rule: RecurringRule,
  categories: Category[],
): string {
  const cat = formatCategoryLabel(categories, rule.categoryId)
  return rule.note ? `${cat} · ${rule.note}` : cat
}
