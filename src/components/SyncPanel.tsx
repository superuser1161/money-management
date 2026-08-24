import {
  Cloud,
  CloudOff,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  LogOut,
  RefreshCw,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import type { SyncState } from '@/hooks/useCloudSync'
import { notifyError, notifySuccess } from '@/lib/notify'

interface SyncPanelSignedInProps {
  mode: 'signed-in'
  email: string | undefined
  syncState: SyncState
  lastSyncedAt: string | null
  syncError: string | null
  pendingLocalChanges?: boolean
  hasConflict?: boolean
  conflictRemoteAt?: string | null
  onSyncNow: () => void
  onSignOut: () => void
  onChangePassword?: (
    currentPassword: string,
    newPassword: string,
  ) => Promise<void>
  embedded?: boolean
}

interface SyncPanelGuestProps {
  mode: 'guest'
  onSignIn: () => void
  embedded?: boolean
}

type SyncPanelProps = SyncPanelSignedInProps | SyncPanelGuestProps

function formatSyncedAt(iso: string | null) {
  if (!iso) return 'Not synced yet'
  try {
    return new Date(iso).toLocaleString()
  } catch {
    return iso
  }
}

function SyncPasswordField({
  label,
  value,
  onChange,
  autoComplete,
  placeholder,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  autoComplete: string
  placeholder?: string
}) {
  const [show, setShow] = useState(false)
  return (
    <label className="full">
      <span>{label}</span>
      <div className="password-input-wrap">
        <input
          className="password-input"
          type={show ? 'text' : 'password'}
          autoComplete={autoComplete}
          required
          minLength={autoComplete === 'current-password' ? 1 : 6}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
        />
        <button
          type="button"
          className="password-toggle"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? 'Hide password' : 'Show password'}
        >
          {show ? (
            <EyeOff size={16} strokeWidth={2} aria-hidden />
          ) : (
            <Eye size={16} strokeWidth={2} aria-hidden />
          )}
        </button>
      </div>
    </label>
  )
}

export function SyncPanel(props: SyncPanelProps) {
  const syncError = props.mode === 'signed-in' ? props.syncError : null
  const [showChangePassword, setShowChangePassword] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [busy, setPasswordBusy] = useState(false)

  useEffect(() => {
    if (syncError) notifyError(syncError)
  }, [syncError])

  const embedded = props.embedded ?? false
  const panelClass = `accounts-panel${embedded ? ' settings-embedded-panel' : ''}`

  if (props.mode === 'guest') {
    return (
      <section className={panelClass}>
        {!embedded && (
          <div className="list-head">
            <h2 className="section-title-with-icon">
              <CloudOff size={18} strokeWidth={2} aria-hidden />
              Cloud sync
            </h2>
          </div>
        )}
        <p className="more-copy">
          Your budget is saved on this device. Sign in to sync across phones and
          computers.
        </p>
        <div className="more-actions">
          <button type="button" className="primary-btn" onClick={props.onSignIn}>
            <LogIn size={16} strokeWidth={2} aria-hidden />
            Sign in to sync
          </button>
        </div>
      </section>
    )
  }

  const {
    email,
    syncState,
    lastSyncedAt,
    pendingLocalChanges = false,
    hasConflict = false,
    conflictRemoteAt = null,
    onSyncNow,
    onSignOut,
    onChangePassword,
  } = props
  const syncBusy = syncState === 'syncing'

  function resetPasswordForm() {
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setShowChangePassword(false)
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault()
    if (!onChangePassword) return
    if (newPassword.length < 6) {
      notifyError('Password too short', 'Use at least 6 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      notifyError('Passwords do not match')
      return
    }
    setPasswordBusy(true)
    try {
      await onChangePassword(currentPassword, newPassword)
      notifySuccess('Password updated')
      resetPasswordForm()
    } catch {
      /* error via auth hook / toast from caller */
    } finally {
      setPasswordBusy(false)
    }
  }

  return (
    <section className={panelClass}>
      {!embedded && (
        <div className="list-head">
          <h2 className="section-title-with-icon">
            <Cloud size={18} strokeWidth={2} aria-hidden />
            Cloud sync
          </h2>
        </div>
      )}
      <p className="more-copy">
        Signed in as <strong>{email ?? '—'}</strong>. Changes sync to your other
        devices when online. Prefer editing on one device at a time.
      </p>

      {hasConflict && (
        <div className="sync-conflict-banner" role="status">
          <strong>Sync conflict</strong>
          <span>
            This device and the cloud both changed
            {conflictRemoteAt
              ? ` (cloud updated ${formatSyncedAt(conflictRemoteAt)})`
              : ''}
            . Choose which copy to keep in the dialog — keeping this device
            overwrites the cloud; using cloud replaces local data.
          </span>
        </div>
      )}

      <div className="sync-status-row">
        {syncState === 'error' || hasConflict ? (
          <CloudOff size={16} strokeWidth={2} aria-hidden />
        ) : (
          <Cloud size={16} strokeWidth={2} aria-hidden />
        )}
        <span className="accounts-meta">
          {syncBusy
            ? 'Syncing…'
            : hasConflict
              ? 'Paused — resolve conflict'
              : syncState === 'error'
                ? 'Sync error'
                : pendingLocalChanges
                  ? `Unsaved local changes · last sync ${formatSyncedAt(lastSyncedAt)}`
                  : `Last sync: ${formatSyncedAt(lastSyncedAt)}`}
        </span>
      </div>

      <div className="more-actions">
        <button
          type="button"
          className="secondary-btn"
          disabled={syncBusy || hasConflict}
          onClick={onSyncNow}
          title={
            hasConflict
              ? 'Resolve the conflict first'
              : pendingLocalChanges
                ? 'Push local changes and pull remote'
                : undefined
          }
        >
          <RefreshCw size={16} strokeWidth={2} aria-hidden />
          Sync now
        </button>
        {onChangePassword && (
          <button
            type="button"
            className={`secondary-btn ${showChangePassword ? 'is-open' : ''}`}
            onClick={() => {
              if (showChangePassword) resetPasswordForm()
              else setShowChangePassword(true)
            }}
          >
            <KeyRound size={16} strokeWidth={2} aria-hidden />
            {showChangePassword ? 'Cancel password change' : 'Change password'}
          </button>
        )}
        <button type="button" className="secondary-btn" onClick={onSignOut}>
          <LogOut size={16} strokeWidth={2} aria-hidden />
          Sign out
        </button>
      </div>

      {showChangePassword && onChangePassword && (
        <form
          className="manage-editor sync-password-form"
          onSubmit={(e) => void handleChangePassword(e)}
        >
          <div className="manage-editor-titles">
            <h3 className="sync-password-title">Change password</h3>
            <p className="manage-editor-sub">
              Enter your current password, then choose a new one.
            </p>
          </div>
          <div className="form-grid manage-editor-fields">
            <SyncPasswordField
              label="Current password"
              value={currentPassword}
              onChange={setCurrentPassword}
              autoComplete="current-password"
            />
            <SyncPasswordField
              label="New password"
              value={newPassword}
              onChange={setNewPassword}
              autoComplete="new-password"
              placeholder="At least 6 characters"
            />
            <SyncPasswordField
              label="Confirm new password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              autoComplete="new-password"
              placeholder="Repeat new password"
            />
          </div>
          <button
            type="submit"
            className="primary-btn"
            disabled={busy}
          >
            <KeyRound size={16} strokeWidth={2} aria-hidden />
            {busy ? 'Updating…' : 'Update password'}
          </button>
        </form>
      )}
    </section>
  )
}
