import { motion, useReducedMotion } from 'framer-motion'
import { ArrowLeft, Compass, MapPin, Shield } from 'lucide-react'
import { Logo } from '@/components/Logo'
import { softSpring } from '@/lib/motion'

interface NotFoundScreenProps {
  onGoHome: () => void
}

function normalizePath(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, '')
  return trimmed === '' ? '/' : trimmed
}

function LostLedgerMark() {
  return (
    <svg
      className="not-found-mark"
      viewBox="0 0 120 88"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <rect className="not-found-mark-plate" x="8" y="10" width="104" height="68" rx="16" />
      <rect className="not-found-mark-line not-found-mark-line--strong" x="22" y="24" width="48" height="8" rx="4" />
      <rect className="not-found-mark-line" x="22" y="40" width="76" height="6" rx="3" />
      <rect className="not-found-mark-line" x="22" y="52" width="58" height="6" rx="3" />
      <rect className="not-found-mark-bar not-found-mark-bar--a" x="78" y="48" width="8" height="16" rx="3" />
      <rect className="not-found-mark-bar not-found-mark-bar--b" x="90" y="40" width="8" height="24" rx="3" />
      <rect
        className="not-found-mark-bar not-found-mark-bar--ghost"
        x="102"
        y="28"
        width="8"
        height="12"
        rx="3"
      />
    </svg>
  )
}

function NotFoundAside() {
  return (
    <aside className="not-found-aside">
      <div className="brand auth-brand">
        <Logo />
      </div>
      <div className="not-found-aside-visual">
        <LostLedgerMark />
      </div>
      <h2 className="not-found-aside-title">Still on the right track</h2>
      <p className="not-found-aside-copy">
        This URL isn’t part of the app, but your accounts, budgets, and activity
        are waiting at home.
      </p>
      <ul className="not-found-aside-points">
        <li>
          <MapPin size={16} strokeWidth={2} aria-hidden />
          <span>Only known routes open Daniel screens</span>
        </li>
        <li>
          <Shield size={16} strokeWidth={2} aria-hidden />
          <span>Your local data stays untouched</span>
        </li>
      </ul>
    </aside>
  )
}

export function NotFoundScreen({ onGoHome }: NotFoundScreenProps) {
  const reduce = useReducedMotion()
  const path = normalizePath(window.location.pathname)

  return (
    <div className="app-shell auth-shell not-found-shell">
      <div className="atmosphere" aria-hidden />
      <motion.div
        className="not-found-stage"
        initial={reduce ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={softSpring}
      >
        <NotFoundAside />

        <main className="not-found-panel" aria-labelledby="not-found-title">
          <div className="brand auth-brand not-found-brand-mobile">
            <Logo />
          </div>

          <div className="not-found-hero">
            <div className="not-found-visual not-found-visual--mobile">
              <LostLedgerMark />
              <span className="not-found-badge" aria-hidden>
                <Compass size={14} strokeWidth={2.25} />
              </span>
            </div>
            <p className="not-found-code" aria-hidden>
              404
            </p>
          </div>

          <div className="not-found-copy">
            <h2 id="not-found-title" className="not-found-title">
              This page drifted off the ledger
            </h2>
            <p className="not-found-subtitle">
              The path you opened isn’t part of Daniel. Your budgets and
              balances are still right where you left them.
            </p>
            {path !== '/' && (
              <p className="not-found-path" title={path}>
                <code>{path}</code>
              </p>
            )}
          </div>

          <div className="not-found-actions">
            <button
              type="button"
              className="primary-btn not-found-btn"
              onClick={onGoHome}
            >
              <ArrowLeft size={16} strokeWidth={2.25} aria-hidden />
              Back to home
            </button>
          </div>
        </main>
      </motion.div>
    </div>
  )
}
