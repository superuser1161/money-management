import { differenceInCalendarDays, parseISO } from 'date-fns'
import { Pencil, Plus, Target, Trash2, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { formatMoney, todayISO } from '@/lib/format'
import { notifyConfirm, notifyError, notifySuccess } from '@/lib/notify'
import type { BudgetAccount, Goal } from '@/types'
import { BottomSheet } from './BottomSheet'
import { SmoothDatePicker } from './ui/SmoothDatePicker'
import { SmoothSelect } from './ui/SmoothSelect'

interface GoalsManagerProps {
  goals: Goal[]
  accounts: BudgetAccount[]
  defaultAccountId?: string
  embedded?: boolean
  onAdd: (input: {
    name: string
    targetAmount: number
    currentAmount?: number
    accountId?: string
    deadline?: string
  }) => void
  onUpdate: (
    id: string,
    patch: Partial<Omit<Goal, 'id' | 'createdAt'>>,
  ) => void
  onContribute: (id: string, amount: number, accountId: string) => boolean
  onWithdraw: (id: string, amount: number, accountId: string) => boolean
  onDelete: (id: string) => void
}

function deadlineMeta(deadline?: string) {
  if (!deadline) return null
  const days = differenceInCalendarDays(parseISO(deadline), parseISO(todayISO()))
  if (days < 0) return { label: `${Math.abs(days)}d overdue`, tone: 'warn' as const }
  if (days === 0) return { label: 'Due today', tone: 'warn' as const }
  if (days <= 14) return { label: `${days}d left`, tone: 'warn' as const }
  return { label: `${days}d left`, tone: 'neutral' as const }
}

export function GoalsManager({
  goals,
  accounts,
  defaultAccountId = '',
  embedded = false,
  onAdd,
  onUpdate,
  onContribute,
  onWithdraw,
  onDelete,
}: GoalsManagerProps) {
  const [open, setOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [target, setTarget] = useState('')
  const [current, setCurrent] = useState('')
  const [accountId, setAccountId] = useState(defaultAccountId)
  const [deadline, setDeadline] = useState('')
  const [contributeAmounts, setContributeAmounts] = useState<Record<string, string>>(
    {},
  )
  const [contributeAccounts, setContributeAccounts] = useState<Record<string, string>>(
    {},
  )

  function resetForm() {
    setName('')
    setTarget('')
    setCurrent('')
    setAccountId(defaultAccountId)
    setDeadline('')
    setEditingId(null)
  }

  function openCreate() {
    resetForm()
    setOpen(true)
  }

  function openEdit(goal: Goal) {
    setEditingId(goal.id)
    setName(goal.name)
    setTarget(String(goal.targetAmount))
    setCurrent(String(goal.currentAmount))
    setAccountId(goal.accountId || defaultAccountId)
    setDeadline(goal.deadline || '')
    setOpen(true)
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const targetAmount = Number(target)
    if (!name.trim() || !targetAmount || targetAmount <= 0) return

    if (editingId) {
      onUpdate(editingId, {
        name: name.trim(),
        targetAmount,
        currentAmount: Number(current) || 0,
        accountId: accountId || undefined,
        deadline: deadline || undefined,
      })
      notifySuccess('Goal updated')
    } else {
      onAdd({
        name: name.trim(),
        targetAmount,
        currentAmount: Number(current) || 0,
        accountId: accountId || undefined,
        deadline: deadline || undefined,
      })
      notifySuccess('Goal created')
    }
    resetForm()
    setOpen(false)
  }

  function resolveAccount(goal: Goal) {
    return (
      contributeAccounts[goal.id] ||
      goal.accountId ||
      defaultAccountId ||
      accounts[0]?.id ||
      ''
    )
  }

  return (
    <section className={`accounts-panel${embedded ? ' settings-embedded-panel' : ''}`}>
      <div className={`list-head${embedded ? ' settings-embedded-head' : ''}`}>
        {!embedded && (
          <h2 className="section-title-with-icon">
            <Target size={18} strokeWidth={2} aria-hidden />
            Goals
          </h2>
        )}
        <button
          type="button"
          className={`manage-btn ${open ? 'is-open' : ''}`}
          aria-expanded={open}
          onClick={() => {
            if (open) {
              resetForm()
              setOpen(false)
            } else {
              openCreate()
            }
          }}
        >
          {open ? (
            <X size={14} strokeWidth={2.25} aria-hidden />
          ) : (
            <Plus size={14} strokeWidth={2.25} aria-hidden />
          )}
          {open ? 'Close' : 'Add'}
        </button>
      </div>

      <div className="goals-list">
        {goals.length === 0 && (
          <div className="empty-inline">
            <strong>No savings goals yet</strong>
            <span>Add a goal to track progress toward something you care about.</span>
          </div>
        )}
        {goals.map((goal) => {
          const pct = Math.min(100, (goal.currentAmount / goal.targetAmount) * 100)
          const due = deadlineMeta(goal.deadline)
          const moneyAccount = resolveAccount(goal)
          return (
            <div key={goal.id} className="goal-card">
              <div className="goal-head">
                <div>
                  <p className="goal-name">{goal.name}</p>
                  <p className="goal-meta">
                    {formatMoney(goal.currentAmount)} / {formatMoney(goal.targetAmount)}
                    {due && (
                      <span className={`goal-deadline is-${due.tone}`}>
                        {' · '}
                        {due.label}
                      </span>
                    )}
                  </p>
                </div>
                <div className="row-actions" role="group" aria-label="Goal actions">
                  <button
                    type="button"
                    className="tile-action tile-action--edit"
                    aria-label={`Edit ${goal.name}`}
                    title="Edit"
                    onClick={() => openEdit(goal)}
                  >
                    <Pencil size={15} strokeWidth={2.25} aria-hidden />
                  </button>
                  <button
                    type="button"
                    className="tile-action tile-action--delete"
                    aria-label={`Delete ${goal.name}`}
                    title="Delete"
                    onClick={() => {
                      notifyConfirm({
                        title: `Delete “${goal.name}”?`,
                        description:
                          'Progress will be removed. Past contributions stay in activity.',
                        confirmLabel: 'Delete',
                        danger: true,
                        onConfirm: () => {
                          onDelete(goal.id)
                          notifySuccess('Goal deleted')
                        },
                      })
                    }}
                  >
                    <Trash2 size={15} strokeWidth={2.25} aria-hidden />
                  </button>
                </div>
              </div>
              <div className="budget-bar" aria-hidden>
                <span style={{ width: `${pct}%` }} />
              </div>
              <div className="goal-contribute">
                {accounts.length > 0 && (
                  <SmoothSelect
                    value={moneyAccount}
                    onChange={(v) =>
                      setContributeAccounts((prev) => ({ ...prev, [goal.id]: v }))
                    }
                    aria-label={`Account for ${goal.name}`}
                    options={accounts.map((a) => ({ value: a.id, label: a.name }))}
                  />
                )}
                <input
                  type="number"
                  min="0"
                  step="any"
                  placeholder="Amount"
                  value={contributeAmounts[goal.id] ?? ''}
                  onChange={(e) =>
                    setContributeAmounts((prev) => ({
                      ...prev,
                      [goal.id]: e.target.value,
                    }))
                  }
                />
                <button
                  type="button"
                  className="text-btn"
                  onClick={() => {
                    const value = Number(contributeAmounts[goal.id])
                    if (!value || value <= 0) return
                    if (!moneyAccount) {
                      notifyError(
                        'Pick an account',
                        'Contributions move money from an account.',
                      )
                      return
                    }
                    const ok = onContribute(goal.id, value, moneyAccount)
                    if (!ok) {
                      notifyError(
                        'Not enough balance',
                        'Contribution would take the account below zero.',
                      )
                      return
                    }
                    setContributeAmounts((prev) => ({ ...prev, [goal.id]: '' }))
                    notifySuccess('Contribution saved', 'Money moved and goal updated')
                  }}
                >
                  Contribute
                </button>
                <button
                  type="button"
                  className="text-btn"
                  onClick={() => {
                    const value = Number(contributeAmounts[goal.id])
                    if (!value || value <= 0) return
                    if (!moneyAccount) {
                      notifyError(
                        'Pick an account',
                        'Withdrawals return money to an account.',
                      )
                      return
                    }
                    const ok = onWithdraw(goal.id, value, moneyAccount)
                    if (!ok) {
                      notifyError(
                        'Cannot withdraw',
                        'Amount exceeds saved progress.',
                      )
                      return
                    }
                    setContributeAmounts((prev) => ({ ...prev, [goal.id]: '' }))
                    notifySuccess('Withdrawal saved', 'Money returned to account')
                  }}
                >
                  Withdraw
                </button>
              </div>
            </div>
          )
        })}
      </div>

      <BottomSheet
        open={open}
        title={editingId ? 'Edit goal' : 'New goal'}
        onClose={() => {
          resetForm()
          setOpen(false)
        }}
      >
        <form className="manage-editor manage-editor--sheet" onSubmit={handleSubmit}>
          <p className="manage-editor-sub">
            {editingId
              ? 'Update target, progress, or deadline.'
              : 'Set a savings target and track progress.'}
          </p>
          <div className="form-grid manage-editor-fields">
            <label className="full">
              <span>Name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. New phone"
                required
                maxLength={40}
              />
            </label>
            <label>
              <span>Target</span>
              <input
                type="number"
                min="0"
                step="any"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                required
              />
            </label>
            <label>
              <span>Saved so far</span>
              <input
                type="number"
                min="0"
                step="any"
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
              />
            </label>
            {accounts.length > 0 && (
              <label className="full">
                <span>Funding account</span>
                <SmoothSelect
                  value={accountId || '__none__'}
                  onChange={(v) => setAccountId(v === '__none__' ? '' : v)}
                  placeholder="Choose when contributing"
                  options={[
                    { value: '__none__', label: 'Choose when contributing' },
                    ...accounts.map((a) => ({ value: a.id, label: a.name })),
                  ]}
                />
              </label>
            )}
            <label className="full">
              <span>Deadline (optional)</span>
              <SmoothDatePicker value={deadline} onChange={setDeadline} />
            </label>
          </div>
          <div className="manage-editor-actions">
            <button
              type="button"
              className="secondary-btn"
              onClick={() => {
                resetForm()
                setOpen(false)
              }}
            >
              Cancel
            </button>
            <button type="submit" className="primary-btn">
              {editingId ? 'Save goal' : 'Create goal'}
            </button>
          </div>
        </form>
      </BottomSheet>
    </section>
  )
}
