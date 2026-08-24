import { currencyFractionDigits } from './fx'

export function formatMoney(amount: number, currency = 'MMK') {
  const code = (currency || 'MMK').toUpperCase()
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
      maximumFractionDigits: currencyFractionDigits(code),
      minimumFractionDigits: 0,
    }).format(amount)
  } catch {
    const digits = currencyFractionDigits(code)
    return `${code} ${amount.toLocaleString('en-US', {
      maximumFractionDigits: digits,
      minimumFractionDigits: 0,
    })}`
  }
}

export function formatMonthLabel(monthKey: string) {
  const [year, month] = monthKey.split('-').map(Number)
  return new Date(year, month - 1, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })
}

export function toMonthKey(date: string | Date) {
  const d = typeof date === 'string' ? new Date(date + 'T00:00:00') : date
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  return `${y}-${m}`
}

export function todayISO() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function shiftMonth(monthKey: string, delta: number) {
  const [year, month] = monthKey.split('-').map(Number)
  const d = new Date(year, month - 1 + delta, 1)
  return toMonthKey(d)
}
