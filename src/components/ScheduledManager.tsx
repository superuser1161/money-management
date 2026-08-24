import { useMemo, useState, type FormEvent } from 'react'
import { CalendarClock, Plus, Trash2, X } from 'lucide-react'
import { formatCategoryLabel, categorySelectOptions } from '@/lib/categories'
import { formatMoney, todayISO } from '@/lib/format'
import { notifyConfirm, notifySuccess } from '@/lib/notify'
import type {
  BudgetAccount,
  Category,
  EntryType,
  ScheduledTransaction,
} from '@/types'
import { BottomSheet } from './BottomSheet'
import { SmoothDatePicker } from './ui/SmoothDatePicker'
import { SmoothSelect } from './ui/SmoothSelect'

interface ScheduledManagerProps {
  items: ScheduledTransaction[]
  accounts: BudgetAccount[]
  categories: Category[]
  defaultAccountId: string
  currency?: string
  onAdd: (input: Omit<ScheduledTransaction, 'id' | 'status'>) => void
  onUpdate: (
    id: string,
    patch: Partial<Omit<ScheduledTransaction, 'id'>>,
  ) => void
  onDelete: (id: string) => void
}

export function ScheduledManager({
  items,
  accounts,
  categories,
  defaultAccountId,
  currency = 'MMK',
  onAdd,
  onUpdate,
  onDelete,
}: ScheduledManagerProps) {
  const [open, setOpen] = useState(false)
  const [type, setType] = useState<EntryType>('expense')
  const [accountId, setAccountId] = useState(defaultAccountId)
  const [categoryId, setCategoryId] = useState('')
  const [amount, setAmount] = useState('')
  const [payee, setPayee] = useState('')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(todayISO())
  const [remind, setRemind] = useState(true)

  const pending = useMemo(
    () =>
      items
        .filter((i) => i.status === 'pending')
        .slice()
        .sort((a, b) => a.date.localeCompare(b.date)),
    [items],
  )

  const categoryOptions = useMemo(
    () => categorySelectOptions(categories, type),
    [categories, type],
  )

  const resolvedCategoryId =
    categoryId && categoryOptions.some((c) => c.value === categoryId)
      ? categoryId
      : (categoryOptions[0]?.value ?? '')

  function reset() {
    setType('expense')
    setAccountId(defaultAccountId)
    setCategoryId('')
    setAmount('')
    setPayee('')
    setNote('')
    setDate(todayISO())
    setRemind(true)
  }

  function handleAdd(e: FormEvent) {
    e.preventDefault()
    const value = Number(amount)
    if (!(value > 0) || !accountId || !resolvedCategoryId) return
    onAdd({
      accountId,
      categoryId: resolvedCategoryId,
      type,
      amount: value,
      note: note.trim(),
      payee: payee.trim() || undefined,
      date,
      remind,
    })
    notifySuccess('Scheduled')
    reset()
    setOpen(false)
  }

  return (
    <section className="accounts-panel">
      <div className="list-head">
        <h2 className="section-title-with-icon">
          <CalendarClock size={18} strokeWidth={2} aria-hidden />
          Scheduled
        </h2>
        <button
          type="button"
          className={`manage-btn ${open ? 'is-open' : ''}`}
          aria-expanded={open}
          onClick={() => {
            if (open) {
              reset()
              setOpen(false)
            } else {
              reset()
              setOpen(true)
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

      <ul className="accounts-list">
        {pending.length === 0 ? (
          <li className="empty-inline">
            <strong>No upcoming one-offs</strong>
            <span>Schedule a future income or expense that isn’t recurring.</span>
          </li>
        ) : (
          pending.map((item) => {
            const title =
              item.payee ||
              item.note ||
              formatCategoryLabel(categories, item.categoryId)
            return (
              <li key={item.id} className="accounts-row category-row is-managing">
                <div className="accounts-main">
                  <span className="account-name">{title}</span>
                  <span className="accounts-meta">
                    {item.date} · {formatMoney(item.amount, currency)} ·{' '}
                    {item.type}
                    {item.remind ? ' · remind' : ''}
                  </span>
                </div>
                <div className="row-actions" role="group" aria-label="Scheduled actions">
                  <button
                    type="button"
                    className="tile-action tile-action--mute"
                    onClick={() => onUpdate(item.id, { status: 'skipped' })}
                    title="Skip"
                    aria-label="Skip scheduled item"
                  >
                    Skip
                  </button>
                  <button
                    type="button"
                    className="tile-action tile-action--delete"
                    aria-label="Delete scheduled item"
                    title="Delete"
                    onClick={() => {
                      notifyConfirm({
                        title: 'Delete scheduled item?',
                        confirmLabel: 'Delete',
                        danger: true,
                        onConfirm: () => {
                          onDelete(item.id)
                          notifySuccess('Deleted')
                        },
                      })
                    }}
                  >
                    <Trash2 size={15} strokeWidth={2.25} aria-hidden />
                  </button>
                </div>
              </li>
            )
          })
        )}
      </ul>

      <BottomSheet
        open={open}
        title="Schedule transaction"
        onClose={() => {
          reset()
          setOpen(false)
        }}
      >
        <form className="manage-editor manage-editor--sheet" onSubmit={handleAdd}>
          <div
            className="type-toggle"
            role="group"
            aria-label="Entry type"
          >
            <button
              type="button"
              className={type === 'expense' ? 'active expense' : ''}
              onClick={() => {
                setType('expense')
                setCategoryId('')
              }}
            >
              Expense
            </button>
            <button
              type="button"
              className={type === 'income' ? 'active income' : ''}
              onClick={() => {
                setType('income')
                setCategoryId('')
              }}
            >
              Income
            </button>
          </div>

          <div className="form-grid manage-editor-fields">
            <label className="full">
              <span>Account</span>
              <SmoothSelect
                value={accountId}
                onChange={setAccountId}
                required
                options={accounts.map((a) => ({ value: a.id, label: a.name }))}
              />
            </label>
            <label className="full">
              <span>Category</span>
              <SmoothSelect
                key={type}
                value={resolvedCategoryId}
                onChange={setCategoryId}
                required
                options={categoryOptions}
              />
            </label>
            <label>
              <span>Amount</span>
              <input
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </label>
            <label>
              <span>Date</span>
              <SmoothDatePicker value={date} onChange={setDate} required />
            </label>
            <label className="full">
              <span>Payee</span>
              <input
                type="text"
                value={payee}
                onChange={(e) => setPayee(e.target.value)}
                placeholder="Optional"
              />
            </label>
            <label className="full">
              <span>Note</span>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional"
              />
            </label>
            <label className="full feature-check">
              <input
                type="checkbox"
                checked={remind}
                onChange={(e) => setRemind(e.target.checked)}
              />
              <span>Browser notification when due</span>
            </label>
          </div>

          <div className="manage-editor-actions">
            <button type="submit" className="primary-btn">
              Schedule
            </button>
            <button
              type="button"
              className="secondary-btn"
              onClick={() => {
                reset()
                setOpen(false)
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      </BottomSheet>
    </section>
  )
}
