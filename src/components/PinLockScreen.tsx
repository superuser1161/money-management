import { Lock } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Logo } from './Logo'
import { isValidPin, markPinUnlocked, verifyPin } from '@/lib/pin'

interface PinLockScreenProps {
  pinHash: string
  pinSalt: string
  onUnlocked: () => void
}

export function PinLockScreen({
  pinHash,
  pinSalt,
  onUnlocked,
}: PinLockScreenProps) {
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!isValidPin(pin)) {
      setError('Enter a 4–8 digit PIN')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const ok = await verifyPin(pin, pinSalt, pinHash)
      if (!ok) {
        setError('Incorrect PIN')
        setPin('')
        return
      }
      markPinUnlocked()
      onUnlocked()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="app-shell auth-shell">
      <div className="atmosphere" aria-hidden />
      <form className="auth-card pin-lock-card" onSubmit={handleSubmit}>
        <div className="brand auth-brand">
          <Logo />
        </div>
        <div className="pin-lock-icon" aria-hidden>
          <Lock size={22} strokeWidth={2} />
        </div>
        <p className="page-subtitle">Enter your PIN to continue</p>
        <label className="full">
          <span className="sr-only">PIN</span>
          <input
            type="password"
            inputMode="numeric"
            autoComplete="current-password"
            pattern="\d{4,8}"
            maxLength={8}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
            placeholder="••••"
            className="pin-input"
            autoFocus
          />
        </label>
        {error && <p className="form-error">{error}</p>}
        <button type="submit" className="primary-btn" disabled={busy || pin.length < 4}>
          {busy ? 'Checking…' : 'Unlock'}
        </button>
      </form>
    </div>
  )
}
