const UNLOCK_KEY = 'daniel-pin-unlocked'

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export function createPinSalt(): string {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return toHex(bytes.buffer)
}

export async function hashPin(pin: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${pin}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return toHex(digest)
}

export async function verifyPin(
  pin: string,
  salt: string,
  hash: string,
): Promise<boolean> {
  if (!salt || !hash) return false
  const next = await hashPin(pin, salt)
  return next === hash
}

export function isPinUnlocked(): boolean {
  try {
    return sessionStorage.getItem(UNLOCK_KEY) === '1'
  } catch {
    return false
  }
}

export function markPinUnlocked() {
  try {
    sessionStorage.setItem(UNLOCK_KEY, '1')
  } catch {
    /* ignore */
  }
}

export function clearPinUnlock() {
  try {
    sessionStorage.removeItem(UNLOCK_KEY)
  } catch {
    /* ignore */
  }
}

export function isValidPin(pin: string): boolean {
  return /^\d{4,8}$/.test(pin)
}
