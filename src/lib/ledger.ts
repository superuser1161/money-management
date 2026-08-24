import type { BudgetAccount, Transaction } from '@/types'
import { isLiabilityKind } from '@/types'

/**
 * Cash / liability impact of one transaction on one account.
 * Liability balances are amount owed (positive = you owe).
 */
export function accountBalance(
  account: BudgetAccount,
  transactions: Transaction[],
): number {
  const liability = isLiabilityKind(account.kind)
  let balance = account.openingBalance

  for (const tx of transactions) {
    if (tx.type === 'transfer') {
      if (tx.accountId === account.id) {
        // Leaving this account: cash decreases; liability cash-advance increases owed
        balance += liability ? tx.amount : -tx.amount
      }
      if (tx.transferAccountId === account.id) {
        const creditAmt = tx.transferAmountTo ?? tx.amount
        // Receiving: cash increases; liability payment decreases owed
        balance += liability ? -creditAmt : creditAmt
      }
      continue
    }

    if (tx.accountId !== account.id) continue

    if (tx.type === 'income') {
      balance += liability ? -tx.amount : tx.amount
    } else if (tx.type === 'expense') {
      balance += liability ? tx.amount : -tx.amount
    } else if (tx.type === 'adjustment') {
      const delta =
        tx.adjustmentDirection === 'decrease' ? -tx.amount : tx.amount
      // adjustment increase on liability = you owe more → +balance
      // For cash: increase = +balance. Keep same sign for both.
      balance += delta
    }
  }

  return balance
}

export function transactionDeltaForAccount(
  tx: Transaction,
  account: BudgetAccount,
): number {
  if (!(tx.amount > 0)) return 0
  const liability = isLiabilityKind(account.kind)

  if (tx.type === 'transfer') {
    if (tx.accountId === account.id) {
      return liability ? tx.amount : -tx.amount
    }
    if (tx.transferAccountId === account.id) {
      const creditAmt = tx.transferAmountTo ?? tx.amount
      return liability ? -creditAmt : creditAmt
    }
    return 0
  }

  if (tx.accountId !== account.id) return 0

  if (tx.type === 'income') return liability ? -tx.amount : tx.amount
  if (tx.type === 'expense') return liability ? tx.amount : -tx.amount
  if (tx.type === 'adjustment') {
    return tx.adjustmentDirection === 'decrease' ? -tx.amount : tx.amount
  }
  return 0
}
