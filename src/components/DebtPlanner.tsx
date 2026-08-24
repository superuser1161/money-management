import { Landmark } from 'lucide-react'
import { formatMoney } from '@/lib/format'
import { projectDebtPayoff } from '@/lib/debt'
import { isLiabilityKind, type BudgetAccount, type DebtPlan } from '@/types'

interface DebtPlannerProps {
  accounts: BudgetAccount[]
  balances: Record<string, number>
  plan: DebtPlan
  currency?: string
  onUpdate: (patch: Partial<Omit<DebtPlan, 'id'>>) => void
}

export function DebtPlanner({
  accounts,
  balances,
  plan,
  currency = 'MMK',
  onUpdate,
}: DebtPlannerProps) {
  const debts = accounts
    .filter((a) => isLiabilityKind(a.kind))
    .map((account) => ({
      account,
      balance: Math.max(0, balances[account.id] ?? 0),
    }))
    .filter((d) => d.balance > 0)

  const projection =
    debts.length > 0 ? projectDebtPayoff(debts, plan) : null

  return (
    <section className="accounts-panel">
      <div className="list-head">
        <h2 className="section-title-with-icon">
          <Landmark size={18} strokeWidth={2} aria-hidden />
          Debt payoff
        </h2>
      </div>

      {debts.length === 0 ? (
        <div className="empty-inline">
          <strong>No active debts</strong>
          <span>
            Add a credit or loan account with a balance to plan payoff order.
          </span>
        </div>
      ) : (
        <>
          <div
            className="type-toggle debt-method-toggle"
            role="group"
            aria-label="Payoff method"
          >
            <button
              type="button"
              className={plan.method === 'snowball' ? 'active expense' : ''}
              onClick={() => onUpdate({ method: 'snowball' })}
            >
              Snowball
            </button>
            <button
              type="button"
              className={plan.method === 'avalanche' ? 'active income' : ''}
              onClick={() => onUpdate({ method: 'avalanche' })}
            >
              Avalanche
            </button>
          </div>

          <div className="form-grid debt-extra-grid">
            <label className="full">
              <span>Extra monthly payment</span>
              <input
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                placeholder="0"
                value={plan.extraPayment || ''}
                onChange={(e) =>
                  onUpdate({ extraPayment: Number(e.target.value) || 0 })
                }
              />
            </label>
          </div>

          <ul className="accounts-list debt-accounts">
            {debts.map(({ account, balance }) => (
              <li key={account.id} className="accounts-row">
                <div className="accounts-main">
                  <span className="account-name">{account.name}</span>
                  <span className="accounts-meta">
                    {formatMoney(balance, account.currency)}
                    {account.apr != null ? ` · ${account.apr}% APR` : ''}
                  </span>
                </div>
                <label className="debt-min-field">
                  <span>Min</span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    value={plan.minimums[account.id] ?? ''}
                    placeholder="auto"
                    onChange={(e) =>
                      onUpdate({
                        minimums: {
                          ...plan.minimums,
                          [account.id]: Number(e.target.value) || 0,
                        },
                      })
                    }
                  />
                </label>
              </li>
            ))}
          </ul>

          {projection ? (
            <div className="debt-projection-card">
              <p className="debt-projection-summary">
                Payoff in <strong>{projection.totalMonths}</strong> months
                <span className="accounts-meta">
                  {' '}
                  · interest ~{formatMoney(projection.totalInterest, currency)}
                </span>
              </p>
              <ol className="debt-order-list">
                {projection.rows.map((row) => (
                  <li key={row.accountId}>
                    <span className="debt-order-name">{row.name}</span>
                    <span className="accounts-meta">{row.monthsToPayoff} mo</span>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
        </>
      )}
    </section>
  )
}
