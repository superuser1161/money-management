import type {
  BudgetAccount,
  FxRate,
  Transaction,
} from '@/types'
import { isLiabilityKind } from '@/types'
import { convertAmount } from './fx'
import { accountBalance } from './ledger'

export function netWorthInBase(
  accounts: BudgetAccount[],
  transactions: Transaction[],
  baseCurrency: string,
  rates: FxRate[],
): { total: number; missingFx: string[] } {
  let total = 0
  const missingFx: string[] = []

  for (const account of accounts) {
    if (account.includeInOverall === false) continue

    const bal = accountBalance(account, transactions)
    const currency = (account.currency || 'MMK').toUpperCase()
    const base = baseCurrency.toUpperCase()

    let valueInBase: number
    if (currency === base) {
      valueInBase = bal
    } else {
      const converted = convertAmount(bal, currency, base, rates)
      if (converted === null) {
        missingFx.push(currency)
        continue
      }
      valueInBase = converted
    }

    total += isLiabilityKind(account.kind) ? -Math.abs(valueInBase) : valueInBase
  }

  return { total, missingFx: [...new Set(missingFx)] }
}
