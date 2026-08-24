import { ArrowLeft, SlidersHorizontal } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { todayISO } from '@/lib/format'
import type { AdjustmentDirection, BudgetAccount, Transaction } from '@/types'
import { SmoothDatePicker } from './ui/SmoothDatePicker'
import { SmoothSelect } from './ui/SmoothSelect'

interface AdjustmentFormProps {
  accounts: BudgetAccount[]
  defaultAccountId: string
  editing?: Transaction | null
  onSubmit: (input: {
    accountId: string
    direction: AdjustmentDirection
    amount: number
    note: string
    date: string
  }) => void
  onCancel?: () => void
  onDelete?: () => void
}

export function AdjustmentForm({
  accounts,
  defaultAccountId,
  editing = null,
  onSubmit,
  onCancel,
  onDelete,
}: AdjustmentFormProps) {
  const [accountId, setAccountId] = useState(
    editing?.accountId || defaultAccountId || accounts[0]?.id || '',
  )
  const [direction, setDirection] = useState<AdjustmentDirection>(
    editing?.adjustmentDirection ?? 'increase',
  )
  const [amount, setAmount] = useState(editing ? String(editing.amount) : '')
  const [note, setNote] = useState(editing?.note ?? '')
  const [date, setDate] = useState(editing?.date ?? todayISO())

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const value = Number(amount)
    if (!value || value <= 0 || !accountId) return
    onSubmit({
      accountId,
      direction,
      amount: value,
      note: note.trim(),
      date,
    })
  }

  return (
    <form className="tx-form" onSubmit={handleSubmit}>
      <div className="form-head">
        <h2 className="section-title-with-icon">
          <SlidersHorizontal size={18} strokeWidth={2} aria-hidden />
          {editing ? 'Edit adjustment' : 'Balance adjustment'}
        </h2>
        {onCancel && (
          <button type="button" className="manage-btn" onClick={onCancel}>
            <ArrowLeft size={14} strokeWidth={2.25} aria-hidden />
            Back
          </button>
        )}
      </div>

      <p className="form-hint">
        Correct an account balance without recording income, expense, or a
        transfer.
      </p>

      <div className="form-grid">
        <label className="full">
          <span>Account</span>
          <SmoothSelect
            value={accountId}
            onChange={setAccountId}
            required
            aria-label="Account"
            options={accounts.map((a) => ({
              value: a.id,
              label: a.name,
              color: a.color,
              imageDataUrl: a.iconDataUrl,
            }))}
          />
        </label>

        <div className="full">
          <span className="field-label">Direction</span>
          <div className="type-toggle" role="group" aria-label="Adjustment direction">
            <button
              type="button"
              className={direction === 'increase' ? 'active income' : ''}
              onClick={() => setDirection('increase')}
            >
              Increase
            </button>
            <button
              type="button"
              className={direction === 'decrease' ? 'active expense' : ''}
              onClick={() => setDirection('decrease')}
            >
              Decrease
            </button>
          </div>
        </div>

        <label>
          <span>Amount</span>
          <input
            type="number"
            min="0"
            step="any"
            inputMode="decimal"
            placeholder="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            autoFocus
          />
        </label>

        <label>
          <span>Date</span>
          <SmoothDatePicker value={date} onChange={setDate} required />
        </label>

        <label className="full">
          <span>Note</span>
          <input
            type="text"
            placeholder="e.g. Bank reconciliation"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={80}
          />
        </label>
      </div>

      <button type="submit" className="primary-btn" disabled={!accountId}>
        {editing ? 'Save adjustment' : 'Save adjustment'}
      </button>

      {editing && onDelete && (
        <button
          type="button"
          className="secondary-btn full-btn danger-btn"
          onClick={onDelete}
        >
          Delete adjustment
        </button>
      )}
    </form>
  )
}
