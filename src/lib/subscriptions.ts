import type { Transaction } from '@/types'

export interface SubscriptionSuggestion {
  key: string
  payee: string
  amount: number
  cadence: 'weekly' | 'monthly'
  count: number
  lastDate: string
  categoryId: string
}

function similarAmount(a: number, b: number): boolean {
  if (a === 0 || b === 0) return false
  const diff = Math.abs(a - b) / Math.max(a, b)
  return diff <= 0.08
}

function medianGapDays(dates: string[]): number | null {
  if (dates.length < 2) return null
  const sorted = [...dates].sort()
  const gaps: number[] = []
  for (let i = 1; i < sorted.length; i++) {
    const a = new Date(sorted[i - 1] + 'T00:00:00').getTime()
    const b = new Date(sorted[i] + 'T00:00:00').getTime()
    gaps.push(Math.round((b - a) / 86400000))
  }
  gaps.sort((x, y) => x - y)
  return gaps[Math.floor(gaps.length / 2)] ?? null
}

/** Detect recurring merchant charges from expense history. */
export function detectSubscriptions(
  transactions: Transaction[],
  dismissedKeys: string[] = [],
): SubscriptionSuggestion[] {
  const dismissed = new Set(dismissedKeys)
  const byPayee = new Map<string, Transaction[]>()

  for (const tx of transactions) {
    if (tx.type !== 'expense') continue
    const payee = (tx.payee || '').trim()
    if (!payee) continue
    const key = payee.toLowerCase()
    const list = byPayee.get(key) ?? []
    list.push(tx)
    byPayee.set(key, list)
  }

  const out: SubscriptionSuggestion[] = []

  for (const [, list] of byPayee) {
    if (list.length < 3) continue
    const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date))
    const anchor = sorted[sorted.length - 1]
    const cluster = sorted.filter((tx) => similarAmount(tx.amount, anchor.amount))
    if (cluster.length < 3) continue

    const gap = medianGapDays(cluster.map((t) => t.date))
    if (gap === null) continue

    let cadence: 'weekly' | 'monthly' | null = null
    if (gap >= 5 && gap <= 9) cadence = 'weekly'
    else if (gap >= 25 && gap <= 35) cadence = 'monthly'
    if (!cadence) continue

    const payee = (anchor.payee || '').trim()
    const amount = Math.round(anchor.amount * 100) / 100
    const key = `${payee.toLowerCase()}|${amount}|${cadence}`
    if (dismissed.has(key)) continue

    out.push({
      key,
      payee,
      amount,
      cadence,
      count: cluster.length,
      lastDate: cluster[cluster.length - 1].date,
      categoryId: anchor.categoryId,
    })
  }

  return out.sort((a, b) => b.count - a.count)
}
