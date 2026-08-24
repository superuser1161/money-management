import { ArrowLeft, ArrowLeftRight } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { findRate } from '@/lib/fx'
import { todayISO } from '@/lib/format'
import type { BudgetAccount, FxRate, Transaction } from '@/types'
import { SmoothDatePicker } from './ui/SmoothDatePicker'
import { SmoothSelect } from './ui/SmoothSelect'

interface TransferFormProps {
  accounts: BudgetAccount[]
  defaultFromId: string
  fxRates?: FxRate[]
  editing?: Transaction | null
  onSubmit: (input: {
    fromAccountId: string
    toAccountId: string
    amount: number
    note: string
    date: string
    transferAmountTo?: number
  }) => void
  onCancel?: () => void
  onDelete?: () => void
}

export function TransferForm({
  accounts,
  defaultFromId,
  fxRates = [],
  editing = null,
  onSubmit,
  onCancel,
  onDelete,
}: TransferFormProps) {
  const [fromAccountId, setFromAccountId] = useState(
    editing?.accountId || defaultFromId || accounts[0]?.id || '',
  )
  const [toAccountId, setToAccountId] = useState(
    editing?.transferAccountId ||
      accounts.find(
        (a) =>
          a.id !==
          (editing?.accountId || defaultFromId || accounts[0]?.id),
      )?.id ||
      accounts[1]?.id ||
      '',
  )
  const [amount, setAmount] = useState(editing ? String(editing.amount) : '')
  const [amountTo, setAmountTo] = useState(
    editing?.transferAmountTo ? String(editing.transferAmountTo) : '',
  )
  const [note, setNote] = useState(editing?.note ?? '')
  const [date, setDate] = useState(editing?.date ?? todayISO())

  const from = accounts.find((a) => a.id === fromAccountId)
  const to = accounts.find((a) => a.id === toAccountId)
  const crossCurrency =
    Boolean(from && to) &&
    (from?.currency || 'MMK') !== (to?.currency || 'MMK')

  const suggestedTo = useMemo(() => {
    if (!crossCurrency || !from || !to) return null
    const value = Number(amount)
    if (!(value > 0)) return null
    const rate = findRate(fxRates, from.currency || 'MMK', to.currency || 'MMK')
    if (!rate) return null
    return value * rate
  }, [crossCurrency, from, to, amount, fxRates])

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const value = Number(amount)
    if (!value || value <= 0 || !fromAccountId || !toAccountId) return
    if (fromAccountId === toAccountId) return
    let transferAmountTo: number | undefined
    if (crossCurrency) {
      transferAmountTo = Number(amountTo) || suggestedTo || undefined
      if (!(transferAmountTo && transferAmountTo > 0)) return
    }
    onSubmit({
      fromAccountId,
      toAccountId,
      amount: value,
      note: note.trim(),
      date,
      transferAmountTo,
    })
  }

  return (
    <form className="tx-form" onSubmit={handleSubmit}>
      <div className="form-head">
        <h2 className="section-title-with-icon">
          <ArrowLeftRight size={18} strokeWidth={2} aria-hidden />
          {editing ? 'Edit transfer' : 'Transfer'}
        </h2>
        {onCancel && (
          <button type="button" className="manage-btn" onClick={onCancel}>
            <ArrowLeft size={14} strokeWidth={2.25} aria-hidden />
            Back
          </button>
        )}
      </div>

      <div className="form-grid">
        <label className="full">
          <span>From</span>
          <SmoothSelect
            value={fromAccountId}
            onChange={setFromAccountId}
            required
            options={accounts.map((a) => ({
              value: a.id,
              label: `${a.name} (${a.currency || 'MMK'})`,
              color: a.color,
              imageDataUrl: a.iconDataUrl,
            }))}
          />
        </label>

        <label className="full">
          <span>To</span>
          <SmoothSelect
            value={toAccountId}
            onChange={setToAccountId}
            required
            options={accounts.map((a) => ({
              value: a.id,
              label: `${a.name} (${a.currency || 'MMK'})`,
              color: a.color,
              imageDataUrl: a.iconDataUrl,
            }))}
          />
        </label>

        <label>
          <span>Amount ({from?.currency || 'MMK'})</span>
          <input
            type="number"
            min="0"
            step="any"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </label>

        {crossCurrency ? (
          <label>
            <span>Amount to ({to?.currency || 'MMK'})</span>
            <input
              type="number"
              min="0"
              step="any"
              value={
                amountTo || (suggestedTo != null ? String(suggestedTo) : '')
              }
              onChange={(e) => setAmountTo(e.target.value)}
              placeholder={
                suggestedTo != null
                  ? `Suggested ${suggestedTo}`
                  : 'Enter amount in destination currency'
              }
              required
            />
          </label>
        ) : null}

        <label>
          <span>Date</span>
          <SmoothDatePicker value={date} onChange={setDate} required />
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
      </div>

      <button type="submit" className="primary-btn">
        {editing ? 'Save transfer' : 'Transfer'}
      </button>
      {onDelete ? (
        <button
          type="button"
          className="secondary-btn full-btn danger-btn"
          onClick={onDelete}
        >
          Delete
        </button>
      ) : null}
    </form>
  )
}
