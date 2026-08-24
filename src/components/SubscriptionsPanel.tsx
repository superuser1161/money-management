import { Repeat2 } from 'lucide-react'
import { formatCategoryLabel } from '@/lib/categories'
import { formatMoney, todayISO } from '@/lib/format'
import { notifySuccess } from '@/lib/notify'
import type { SubscriptionSuggestion } from '@/lib/subscriptions'
import type { Category, RecurringFrequency, RecurringRule } from '@/types'

interface SubscriptionsPanelProps {
  suggestions: SubscriptionSuggestion[]
  categories: Category[]
  defaultAccountId: string
  currency?: string
  onDismiss: (key: string) => void
  onPromote: (input: Omit<RecurringRule, 'id'>) => void
}

export function SubscriptionsPanel({
  suggestions,
  categories,
  defaultAccountId,
  currency = 'MMK',
  onDismiss,
  onPromote,
}: SubscriptionsPanelProps) {
  return (
    <section className="accounts-panel">
      <div className="list-head">
        <h2 className="section-title-with-icon">
          <Repeat2 size={18} strokeWidth={2} aria-hidden />
          Subscriptions
        </h2>
      </div>

      {suggestions.length === 0 ? (
        <div className="empty-inline">
          <strong>Nothing detected yet</strong>
          <span>
            Add a payee on repeating expenses so Daniel can suggest subscriptions.
          </span>
        </div>
      ) : (
        <ul className="accounts-list">
          {suggestions.map((s) => (
            <li key={s.key} className="accounts-row category-row is-managing">
              <div className="accounts-main">
                <span className="account-name">{s.payee}</span>
                <span className="accounts-meta">
                  {formatMoney(s.amount, currency)} · {s.cadence} · {s.count}× ·{' '}
                  {formatCategoryLabel(categories, s.categoryId)}
                </span>
              </div>
              <div
                className="row-actions"
                role="group"
                aria-label={`${s.payee} actions`}
              >
                <button
                  type="button"
                  className="tile-action tile-action--edit"
                  onClick={() => {
                    const frequency: RecurringFrequency =
                      s.cadence === 'weekly' ? 'weekly' : 'monthly'
                    onPromote({
                      accountId: defaultAccountId,
                      categoryId: s.categoryId,
                      type: 'expense',
                      amount: s.amount,
                      note: s.payee,
                      payee: s.payee,
                      frequency,
                      dayOfMonth:
                        frequency === 'monthly'
                          ? Number(s.lastDate.slice(8, 10))
                          : undefined,
                      dayOfWeek:
                        frequency === 'weekly'
                          ? new Date(s.lastDate + 'T00:00:00').getDay()
                          : undefined,
                      nextDate: todayISO(),
                      active: true,
                    })
                    onDismiss(s.key)
                    notifySuccess('Tracking as recurring')
                  }}
                >
                  Track
                </button>
                <button
                  type="button"
                  className="tile-action tile-action--mute"
                  onClick={() => onDismiss(s.key)}
                >
                  Dismiss
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
