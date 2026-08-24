import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowLeft,
  Cloud,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  Mail,
  Shield,
  UserPlus,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Logo } from '@/components/Logo'
import { softSpring } from '@/lib/motion'
import { notifyError, notifyInfo, notifySuccess } from '@/lib/notify'

type AuthMode = 'signin' | 'signup' | 'forgot'

interface AuthScreenProps {
  onSignIn: (email: string, password: string) => Promise<void>
  onSignUp: (
    email: string,
    password: string,
  ) => Promise<{ needsEmailConfirmation: boolean } | void>
  onResetPassword?: (email: string) => Promise<void>
  onUpdatePassword?: (password: string) => Promise<void>
  /** After clicking the email reset link — session is a recovery session. */
  recovery?: boolean
  error: string | null
  onClearError: () => void
  onContinueLocal?: () => void
  onCancelRecovery?: () => void
}

function AuthAside() {
  return (
    <aside className="auth-aside">
      <div className="brand auth-brand">
        <Logo />
      </div>
      <h2 className="auth-aside-title">Your budget, on every device</h2>
      <p className="auth-aside-copy">
        Keep using Daniel locally anytime. Sign in only when you want cloud sync
        across phone and computer.
      </p>
      <ul className="auth-aside-points">
        <li>
          <Cloud size={16} strokeWidth={2} aria-hidden />
          <span>Optional cloud sync when you are signed in</span>
        </li>
        <li>
          <Shield size={16} strokeWidth={2} aria-hidden />
          <span>Data stays on this device until you choose to sync</span>
        </li>
      </ul>
    </aside>
  )
}

function PasswordField({
  value,
  onChange,
  autoComplete,
  placeholder = 'At least 6 characters',
  label = 'Password',
}: {
  value: string
  onChange: (value: string) => void
  autoComplete: string
  placeholder?: string
  label?: string
}) {
  const [showPassword, setShowPassword] = useState(false)

  return (
    <label className="full">
      <span>{label}</span>
      <div className="password-input-wrap">
        <input
          className="password-input"
          type={showPassword ? 'text' : 'password'}
          autoComplete={autoComplete}
          required
          minLength={6}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
        />
        <button
          type="button"
          className="password-toggle"
          onClick={() => setShowPassword((s) => !s)}
          aria-label={showPassword ? 'Hide password' : 'Show password'}
        >
          {showPassword ? (
            <EyeOff size={16} strokeWidth={2} aria-hidden />
          ) : (
            <Eye size={16} strokeWidth={2} aria-hidden />
          )}
        </button>
      </div>
    </label>
  )
}

export function AuthScreen({
  onSignIn,
  onSignUp,
  onResetPassword,
  onUpdatePassword,
  recovery = false,
  error,
  onClearError,
  onContinueLocal,
  onCancelRecovery,
}: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [info, setInfo] = useState<string | null>(null)
  const [pendingConfirmEmail, setPendingConfirmEmail] = useState<string | null>(
    null,
  )
  const [resetSentTo, setResetSentTo] = useState<string | null>(null)
  const reduce = useReducedMotion()

  useEffect(() => {
    if (error) notifyError(error)
  }, [error])

  useEffect(() => {
    if (info) notifyInfo(info)
  }, [info])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    onClearError()
    setInfo(null)
    setBusy(true)
    try {
      if (recovery) {
        if (!onUpdatePassword) return
        if (password !== confirmPassword) {
          notifyError('Passwords do not match')
          return
        }
        await onUpdatePassword(password)
        notifySuccess('Password updated', 'You can use your new password to sign in.')
        return
      }

      if (mode === 'forgot') {
        if (!onResetPassword) return
        await onResetPassword(email)
        setResetSentTo(email.trim())
        return
      }

      if (mode === 'signin') {
        await onSignIn(email, password)
      } else {
        const result = await onSignUp(email, password)
        if (result?.needsEmailConfirmation) {
          setPendingConfirmEmail(email.trim())
        } else {
          setInfo('Account created successfully.')
        }
      }
    } catch {
      /* error surfaced via props */
    } finally {
      setBusy(false)
    }
  }

  function backFromConfirm() {
    setPendingConfirmEmail(null)
    setMode('signin')
    setPassword('')
    onClearError()
    setInfo(null)
  }

  function switchMode(next: AuthMode) {
    setMode(next)
    setPassword('')
    setConfirmPassword('')
    setResetSentTo(null)
    onClearError()
    setInfo(null)
  }

  if (pendingConfirmEmail) {
    return (
      <div className="app-shell auth-shell">
        <div className="atmosphere" aria-hidden />
        <motion.div
          className="auth-stage"
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={softSpring}
        >
          <AuthAside />
          <main className="auth-card auth-confirm">
            <div className="brand auth-brand auth-brand-mobile">
              <Logo />
            </div>

            <div className="auth-confirm-icon" aria-hidden>
              <Mail size={28} strokeWidth={1.75} />
            </div>

            <h2 className="auth-confirm-title">Check your email</h2>
            <p className="page-subtitle auth-copy">
              We sent a confirmation link to{' '}
              <strong className="auth-confirm-email">{pendingConfirmEmail}</strong>
              . Open it to finish setting up cloud sync.
            </p>

            <ul className="auth-confirm-steps">
              <li>Open the message from Daniel</li>
              <li>
                Tap <em>Confirm email address</em>
              </li>
              <li>Return here and sign in</li>
            </ul>

            <button
              type="button"
              className="primary-btn"
              onClick={backFromConfirm}
            >
              <ArrowLeft size={16} strokeWidth={2} aria-hidden />
              Back to sign in
            </button>

            {onContinueLocal && (
              <button
                type="button"
                className="secondary-btn full-btn auth-skip-btn"
                onClick={onContinueLocal}
              >
                Continue without account
              </button>
            )}
          </main>
        </motion.div>
      </div>
    )
  }

  if (resetSentTo) {
    return (
      <div className="app-shell auth-shell">
        <div className="atmosphere" aria-hidden />
        <motion.div
          className="auth-stage"
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={softSpring}
        >
          <AuthAside />
          <main className="auth-card auth-confirm">
            <div className="brand auth-brand auth-brand-mobile">
              <Logo />
            </div>

            <div className="auth-confirm-icon" aria-hidden>
              <Mail size={28} strokeWidth={1.75} />
            </div>

            <h2 className="auth-confirm-title">Reset link sent</h2>
            <p className="page-subtitle auth-copy">
              If an account exists for{' '}
              <strong className="auth-confirm-email">{resetSentTo}</strong>, we
              sent a password reset link. Open it on this device to choose a new
              password.
            </p>

            <button
              type="button"
              className="primary-btn"
              onClick={() => {
                setResetSentTo(null)
                switchMode('signin')
              }}
            >
              <ArrowLeft size={16} strokeWidth={2} aria-hidden />
              Back to sign in
            </button>
          </main>
        </motion.div>
      </div>
    )
  }

  const title = recovery
    ? 'Choose a new password'
    : mode === 'forgot'
      ? 'Forgot password'
      : mode === 'signin'
        ? 'Sign in'
        : 'Create account'

  const subtitle = recovery
    ? 'Enter a new password for your cloud sync account.'
    : mode === 'forgot'
      ? 'We’ll email you a link to reset your password.'
      : mode === 'signin'
        ? 'Sign in to sync your budget across devices. Optional — you can keep using the app locally.'
        : 'Create an account to enable cloud sync. Your data stays on this device until you sign in.'

  return (
    <div className="app-shell auth-shell">
      <div className="atmosphere" aria-hidden />
      <motion.div
        className="auth-stage"
        initial={reduce ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={softSpring}
      >
        <AuthAside />
        <main className="auth-card">
          <div className="brand auth-brand auth-brand-mobile">
            <Logo />
          </div>

          <div className="auth-card-head">
            <h2 className="auth-card-title">{title}</h2>
            <p className="page-subtitle auth-copy">{subtitle}</p>
          </div>

          {!recovery && mode !== 'forgot' && (
            <div
              className="filter-chips auth-tabs"
              role="tablist"
              aria-label="Auth mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signin'}
                className={`filter-chip ${mode === 'signin' ? 'is-active' : ''}`}
                onClick={() => switchMode('signin')}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                className={`filter-chip ${mode === 'signup' ? 'is-active' : ''}`}
                onClick={() => switchMode('signup')}
              >
                Create account
              </button>
            </div>
          )}

          <form
            className="account-form auth-form"
            onSubmit={(e) => void handleSubmit(e)}
          >
            <div className="form-grid">
              {recovery ? (
                <>
                  <PasswordField
                    label="New password"
                    value={password}
                    onChange={setPassword}
                    autoComplete="new-password"
                  />
                  <PasswordField
                    label="Confirm password"
                    value={confirmPassword}
                    onChange={setConfirmPassword}
                    autoComplete="new-password"
                    placeholder="Repeat new password"
                  />
                </>
              ) : mode === 'forgot' ? (
                <label className="full">
                  <span>Email</span>
                  <input
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </label>
              ) : (
                <>
                  <label className="full">
                    <span>Email</span>
                    <input
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                    />
                  </label>
                  <PasswordField
                    value={password}
                    onChange={setPassword}
                    autoComplete={
                      mode === 'signin' ? 'current-password' : 'new-password'
                    }
                  />
                </>
              )}
            </div>

            {!recovery && mode === 'signin' && onResetPassword && (
              <button
                type="button"
                className="text-btn auth-forgot-link"
                onClick={() => switchMode('forgot')}
              >
                Forgot password?
              </button>
            )}

            <button
              type="submit"
              className="primary-btn auth-submit"
              disabled={busy}
            >
              {recovery || mode === 'forgot' ? (
                <KeyRound size={16} strokeWidth={2} aria-hidden />
              ) : mode === 'signin' ? (
                <LogIn size={16} strokeWidth={2} aria-hidden />
              ) : (
                <UserPlus size={16} strokeWidth={2} aria-hidden />
              )}
              {busy
                ? 'Please wait…'
                : recovery
                  ? 'Update password'
                  : mode === 'forgot'
                    ? 'Send reset link'
                    : mode === 'signin'
                      ? 'Sign in'
                      : 'Create account'}
            </button>
          </form>

          {recovery && onCancelRecovery && (
            <button
              type="button"
              className="secondary-btn full-btn auth-skip-btn"
              onClick={onCancelRecovery}
              disabled={busy}
            >
              Cancel
            </button>
          )}

          {!recovery && mode === 'forgot' && (
            <button
              type="button"
              className="secondary-btn full-btn auth-skip-btn"
              onClick={() => switchMode('signin')}
              disabled={busy}
            >
              <ArrowLeft size={16} strokeWidth={2} aria-hidden />
              Back to sign in
            </button>
          )}

          {!recovery && mode !== 'forgot' && onContinueLocal && (
            <button
              type="button"
              className="secondary-btn full-btn auth-skip-btn"
              onClick={onContinueLocal}
              disabled={busy}
            >
              Continue without account
            </button>
          )}
        </main>
      </motion.div>
    </div>
  )
}
