import type { FxRate } from '@/types'

const ZERO_DECIMAL = new Set(['MMK', 'JPY', 'KRW', 'VND', 'IDR'])

export function currencyFractionDigits(currency: string): number {
  return ZERO_DECIMAL.has(currency.toUpperCase()) ? 0 : 2
}

/** Find rate to convert `from` → `to`. Tries direct, inverse, and via bridge. */
export function findRate(
  rates: FxRate[],
  from: string,
  to: string,
): number | null {
  const a = from.toUpperCase()
  const b = to.toUpperCase()
  if (a === b) return 1

  const direct = rates.find(
    (r) => r.from.toUpperCase() === a && r.to.toUpperCase() === b,
  )
  if (direct && direct.rate > 0) return direct.rate

  const inverse = rates.find(
    (r) => r.from.toUpperCase() === b && r.to.toUpperCase() === a,
  )
  if (inverse && inverse.rate > 0) return 1 / inverse.rate

  // Via a common bridge (prefer USD, then first available)
  const bridges = ['USD', 'EUR', 'MMK']
  for (const bridge of bridges) {
    if (bridge === a || bridge === b) continue
    const toBridge = findRateDirectOrInverse(rates, a, bridge)
    const fromBridge = findRateDirectOrInverse(rates, bridge, b)
    if (toBridge && fromBridge) return toBridge * fromBridge
  }
  return null
}

function findRateDirectOrInverse(
  rates: FxRate[],
  from: string,
  to: string,
): number | null {
  const a = from.toUpperCase()
  const b = to.toUpperCase()
  if (a === b) return 1
  const direct = rates.find(
    (r) => r.from.toUpperCase() === a && r.to.toUpperCase() === b,
  )
  if (direct && direct.rate > 0) return direct.rate
  const inverse = rates.find(
    (r) => r.from.toUpperCase() === b && r.to.toUpperCase() === a,
  )
  if (inverse && inverse.rate > 0) return 1 / inverse.rate
  return null
}

export function convertAmount(
  amount: number,
  from: string,
  to: string,
  rates: FxRate[],
): number | null {
  const rate = findRate(rates, from, to)
  if (rate === null) return null
  return amount * rate
}
