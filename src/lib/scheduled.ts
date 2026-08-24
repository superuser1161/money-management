import type {
  EntryType,
  ScheduledTransaction,
  Transaction,
} from '@/types'
import { createId } from './id'
import { todayISO } from './format'

export function applyDueScheduled(
  scheduled: ScheduledTransaction[],
  transactions: Transaction[],
  today = todayISO(),
): {
  scheduled: ScheduledTransaction[]
  transactions: Transaction[]
  created: number
  dueForNotify: ScheduledTransaction[]
} {
  let created = 0
  const nextScheduled = scheduled.map((s) => ({ ...s }))
  const nextTx = [...transactions]
  const dueForNotify: ScheduledTransaction[] = []

  for (const item of nextScheduled) {
    if (item.status !== 'pending') continue
    if (item.date > today) {
      if (item.remind && item.date === today) dueForNotify.push(item)
      continue
    }

    if (item.remind) dueForNotify.push(item)

    const already = nextTx.some(
      (tx) => tx.scheduledId === item.id && tx.date === item.date,
    )
    if (already) {
      item.status = 'posted'
      continue
    }

    const tx: Transaction = {
      id: createId(),
      accountId: item.accountId,
      categoryId: item.categoryId,
      type: item.type as EntryType,
      amount: item.amount,
      note: item.note,
      payee: item.payee,
      date: item.date,
      scheduledId: item.id,
    }
    nextTx.unshift(tx)
    item.status = 'posted'
    created++
  }

  return {
    scheduled: nextScheduled,
    transactions: nextTx,
    created,
    dueForNotify,
  }
}
