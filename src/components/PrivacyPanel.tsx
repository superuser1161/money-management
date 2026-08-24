import { Eye, EyeOff, Lock, Shield } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import {
  clearPinUnlock,
  createPinSalt,
  hashPin,
  isValidPin,
  markPinUnlocked,
  verifyPin,
} from '@/lib/pin'
import { notifyError, notifySuccess } from '@/lib/notify'
import type { AppSettings } from '@/types'

interface PrivacyPanelProps {
  settings: AppSettings
  embedded?: boolean
  onToggleHidden: (hidden: boolean) => void
  onPatchSettings: (patch: Partial<AppSettings>) => void
}

export function PrivacyPanel({
  settings,
  embedded = false,
  onToggleHidden,
  onPatchSettings,
}: PrivacyPanelProps) {
  const [pin, setPin] = useState('')
  const [confirm, setConfirm] = useState('')
  const [current, setCurrent] = useState('')
  const [busy, setBusy] = useState(false)

  async function enablePin(e: FormEvent) {
    e.preventDefault()
    if (!isValidPin(pin)) {
      notifyError('Invalid PIN', 'Use 4–8 digits.')
      return
    }
    if (pin !== confirm) {
      notifyError('PIN mismatch', 'Confirmation does not match.')
      return
    }
    setBusy(true)
    try {
      const salt = createPinSalt()
      const hash = await hashPin(pin, salt)
      onPatchSettings({ pinEnabled: true, pinHash: hash, pinSalt: salt })
      markPinUnlocked()
      setPin('')
      setConfirm('')
      notifySuccess('PIN lock enabled')
    } finally {
      setBusy(false)
    }
  }

  async function disablePin(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      const ok = await verifyPin(current, settings.pinSalt, settings.pinHash)
      if (!ok) {
        notifyError('Incorrect PIN')
        return
      }
      onPatchSettings({ pinEnabled: false, pinHash: '', pinSalt: '' })
      clearPinUnlock()
      setCurrent('')
      notifySuccess('PIN lock disabled')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className={`accounts-panel${embedded ? ' settings-embedded-panel' : ''}`}>
      {!embedded && (
        <div className="list-head">
          <h2 className="section-title-with-icon">
            <Shield size={18} strokeWidth={2} aria-hidden />
            Privacy
          </h2>
        </div>
      )}

      <button
        type="button"
        className="privacy-toggle-row"
        onClick={() => onToggleHidden(!settings.balancesHidden)}
      >
        <span>
          {settings.balancesHidden ? <EyeOff size={16} /> : <Eye size={16} />}
          Hide balances
        </span>
        <span className="accounts-meta">
          {settings.balancesHidden ? 'On' : 'Off'}
        </span>
      </button>

      <div className="privacy-pin-block">
        <div className="privacy-toggle-row static">
          <span>
            <Lock size={16} />
            App PIN lock
          </span>
          <span className="accounts-meta">
            {settings.pinEnabled ? 'On' : 'Off'}
          </span>
        </div>

        {!settings.pinEnabled ? (
          <form className="account-form" onSubmit={enablePin}>
            <p className="form-hint">
              Require a 4–8 digit PIN each time you open Daniel in this browser.
            </p>
            <div className="form-grid">
              <label>
                <span>New PIN</span>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={8}
                  value={pin}
                  onChange={(e) =>
                    setPin(e.target.value.replace(/\D/g, '').slice(0, 8))
                  }
                  required
                />
              </label>
              <label>
                <span>Confirm</span>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={8}
                  value={confirm}
                  onChange={(e) =>
                    setConfirm(e.target.value.replace(/\D/g, '').slice(0, 8))
                  }
                  required
                />
              </label>
            </div>
            <button type="submit" className="primary-btn" disabled={busy}>
              Enable PIN
            </button>
          </form>
        ) : (
          <form className="account-form" onSubmit={disablePin}>
            <div className="form-grid">
              <label className="full">
                <span>Current PIN</span>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={8}
                  value={current}
                  onChange={(e) =>
                    setCurrent(e.target.value.replace(/\D/g, '').slice(0, 8))
                  }
                  required
                />
              </label>
            </div>
            <button type="submit" className="secondary-btn full-btn" disabled={busy}>
              Disable PIN
            </button>
          </form>
        )}
      </div>
    </section>
  )
}
