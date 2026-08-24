import { useMemo, useState, type FormEvent } from 'react'
import { Pencil, Plus, RefreshCw, Trash2, X } from 'lucide-react'
import { formatMoney, todayISO } from '@/lib/format'
import {
  categorySelectOptions,
  formatCategoryLabel,
} from '@/lib/categories'
import { notifyConfirm, notifySuccess } from '@/lib/notify'
import { formatRecurringFrequency } from '@/lib/recurring'
import type {
  BudgetAccount,
  Category,
  EntryType,
  RecurringFrequency,
  RecurringRule,
} from '@/types'
import { BottomSheet } from './BottomSheet'
import { SmoothDatePicker } from './ui/SmoothDatePicker'
import { SmoothSelect } from './ui/SmoothSelect'

interface RecurringManagerProps {
  rules: RecurringRule[]
  accounts: BudgetAccount[]
  categories: Category[]
  defaultAccountId: string
  embedded?: boolean
  onAdd: (input: Omit<RecurringRule, 'id'>) => void
  onUpdate: (id: string, patch: Partial<Omit<RecurringRule, 'id'>>) => void
  onDelete: (id: string) => void
}

export function RecurringManager({
  rules,
  accounts,
  categories,
  defaultAccountId,
  embedded = false,
  onAdd,
  onUpdate,
  onDelete,
}: RecurringManagerProps) {
  const [open, setOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [type, setType] = useState<EntryType>('expense')
  const [accountId, setAccountId] = useState(defaultAccountId)
  const [categoryId, setCategoryId] = useState('')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [frequency, setFrequency] = useState<RecurringFrequency>('monthly')
  const [intervalDays, setIntervalDays] = useState('14')
  const [endAfterCount, setEndAfterCount] = useState('')
  const [nextDate, setNextDate] = useState(todayISO())
  const [active, setActive] = useState(true)

  const typeCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type],
  )

  const categoryOptions = useMemo(
    () => categorySelectOptions(categories, type),
    [categories, type],
  )

  const resolvedCategoryId =
    categoryId && typeCategories.some((c) => c.id === categoryId)
      ? categoryId
      : typeCategories[0]?.id ?? ''

  function reset() {
    setAmount('')
    setNote('')
    setNextDate(todayISO())
    setFrequency('monthly')
    setIntervalDays('14')
    setEndAfterCount('')
    setType('expense')
    setAccountId(defaultAccountId)
    setCategoryId('')
    setActive(true)
    setEditingId(null)
  }

  function openCreate() {
    reset()
    setOpen(true)
  }

  function openEdit(rule: RecurringRule) {
    setEditingId(rule.id)
    setType(rule.type)
    setAccountId(rule.accountId)
    setCategoryId(rule.categoryId)
    setAmount(String(rule.amount))
    setNote(rule.note)
    setFrequency(rule.frequency)
    setIntervalDays(String(rule.intervalDays ?? 14))
    setEndAfterCount(
      rule.endAfterCount && rule.endAfterCount > 0
        ? String(rule.endAfterCount)
        : '',
    )
    setNextDate(rule.nextDate)
    setActive(rule.active)
    setOpen(true)
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const value = Number(amount)
    if (!value || value <= 0 || !resolvedCategoryId || !accountId) return
    const day = Number(nextDate.slice(8, 10))
    const parsedInterval = Math.max(1, Math.round(Number(intervalDays) || 1))
    const parsedEnd = endAfterCount.trim()
      ? Math.max(1, Math.round(Number(endAfterCount)))
      : undefined
    if (parsedEnd !== undefined && !Number.isFinite(parsedEnd)) return

    const patch: Omit<RecurringRule, 'id'> = {
      accountId,
      categoryId: resolvedCategoryId,
      type,
      amount: value,
      note: note.trim(),
      frequency,
      dayOfMonth:
        frequency === 'monthly' || frequency === 'yearly' ? day : undefined,
      dayOfWeek:
        frequency === 'weekly'
          ? new Date(nextDate + 'T00:00:00').getDay()
          : undefined,
      intervalDays: frequency === 'custom' ? parsedInterval : undefined,
      endAfterCount: parsedEnd,
      nextDate,
      active,
    }
    if (editingId) {
      onUpdate(editingId, patch)
      notifySuccess('Recurring updated')
    } else {
      onAdd(patch)
      notifySuccess('Recurring rule added')
    }
    reset()
    setOpen(false)
  }

  return (
    <section className={`accounts-panel${embedded ? ' settings-embedded-panel' : ''}`}>
      <div className={`list-head${embedded ? ' settings-embedded-head' : ''}`}>
        {!embedded && (
          <h2 className="section-title-with-icon">
            <RefreshCw size={18} strokeWidth={2} aria-hidden />
            Recurring
          </h2>
        )}
        <button
          type="button"
          className={`manage-btn ${open ? 'is-open' : ''}`}
          aria-expanded={open}
          onClick={() => {
            if (open) {
              reset()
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

      <ul className="accounts-list">
        {rules.length === 0 && (
          <li className="empty-inline">
            <strong>No recurring rules yet</strong>
            <span>Add bills or income that repeat so due dates stay visible.</span>
          </li>
        )}
        {rules.map((rule) => {
          const catLabel = formatCategoryLabel(categories, rule.categoryId)
          const account = accounts.find((a) => a.id === rule.accountId)
          const endLabel =
            rule.endAfterCount && rule.endAfterCount > 0
              ? ` · ends after ${rule.endAfterCount}`
              : ''
          return (
            <li key={rule.id} className="accounts-row category-row is-managing">
              <div className="accounts-main">
                <span className="account-name">
                  {catLabel} · {formatMoney(rule.amount)}
                </span>
                <span className="accounts-meta">
                  {formatRecurringFrequency(rule)} · next {rule.nextDate}
                  {endLabel}
                  {account ? ` · ${account.name}` : ''}
                  {!rule.active ? ' · paused' : ''}
                </span>
              </div>
              <div className="row-actions" role="group" aria-label="Recurring actions">
                <button
                  type="button"
                  className="tile-action tile-action--edit"
                  aria-label="Edit recurring"
                  title="Edit"
                  onClick={() => openEdit(rule)}
                >
                  <Pencil size={15} strokeWidth={2.25} aria-hidden />
                </button>
                <button
                  type="button"
                  className="tile-action tile-action--mute"
                  onClick={() =>
                    onUpdate(rule.id, { active: !rule.active })
                  }
                  title={rule.active ? 'Pause' : 'Resume'}
                  aria-label={rule.active ? 'Pause recurring' : 'Resume recurring'}
                >
                  {rule.active ? 'Pause' : 'Resume'}
                </button>
                <button
                  type="button"
                  className="tile-action tile-action--delete"
                  aria-label="Delete recurring"
                  title="Delete"
                  onClick={() => {
                    notifyConfirm({
                      title: 'Delete recurring rule?',
                      description: 'Future auto-entries will stop.',
                      confirmLabel: 'Delete',
                      danger: true,
                      onConfirm: () => {
                        onDelete(rule.id)
                        notifySuccess('Recurring deleted')
                      },
                    })
                  }}
                >
                  <Trash2 size={15} strokeWidth={2.25} aria-hidden />
                </button>
              </div>
            </li>
          )
        })}
      </ul>

      <BottomSheet
        open={open}
        title={editingId ? 'Edit recurring' : 'New recurring'}
        onClose={() => {
          reset()
          setOpen(false)
        }}
      >
        <form className="manage-editor manage-editor--sheet" onSubmit={handleSubmit}>
          <p className="manage-editor-sub">
            {editingId
              ? 'Update amount, schedule, or category.'
              : 'Automate a repeating bill or income.'}
          </p>
          <div className="type-toggle" role="group">
            <button
              type="button"
              className={type === 'expense' ? 'active expense' : ''}
              onClick={() => setType('expense')}
            >
              Expense
            </button>
            <button
              type="button"
              className={type === 'income' ? 'active income' : ''}
              onClick={() => setType('income')}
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
                options={accounts.map((a) => ({ value: a.id, label: a.name }))}
              />
            </label>
            <label className="full">
              <span>Category</span>
              <SmoothSelect
                key={type}
                value={resolvedCategoryId}
                onChange={setCategoryId}
                options={categoryOptions}
              />
            </label>
            <label>
              <span>Amount</span>
              <input
                type="number"
                min="0"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </label>
            <label>
              <span>Frequency</span>
              <SmoothSelect
                value={frequency}
                onChange={(v) => setFrequency(v as RecurringFrequency)}
                options={[
                  { value: 'monthly', label: 'Monthly' },
                  { value: 'weekly', label: 'Weekly' },
                  { value: 'yearly', label: 'Yearly' },
                  { value: 'custom', label: 'Every N days' },
                ]}
              />
            </label>
            {frequency === 'custom' && (
              <label>
                <span>Every N days</span>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={intervalDays}
                  onChange={(e) => setIntervalDays(e.target.value)}
                  required
                />
              </label>
            )}
            <label className={frequency === 'custom' ? '' : 'full'}>
              <span>End after (optional)</span>
              <input
                type="number"
                min="1"
                step="1"
                value={endAfterCount}
                onChange={(e) => setEndAfterCount(e.target.value)}
                placeholder="No limit"
              />
            </label>
            <label className="full">
              <span>Next date</span>
              <SmoothDatePicker value={nextDate} onChange={setNextDate} required />
            </label>
            <label className="full">
              <span>Note</span>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={80}
              />
            </label>
          </div>
          <div className="manage-editor-actions">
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
            <button type="submit" className="primary-btn">
              <Plus size={16} strokeWidth={2} aria-hidden />
              {editingId ? 'Save recurring' : 'Add recurring'}
            </button>
          </div>
        </form>
      </BottomSheet>
    </section>
  )
}
