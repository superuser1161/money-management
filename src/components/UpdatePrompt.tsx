import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { RefreshCw } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { AppIcon } from './Logo'
import { softSpring } from '@/lib/motion'

/** How often to ask the browser to re-fetch sw.js while the app is open. */
const UPDATE_CHECK_MS = 60 * 1000

/**
 * Blocking update gate when a newly deployed build is waiting.
 * Users must update — there is no dismiss / later path.
 */
export function UpdatePrompt() {
  const titleId = useId()
  const descId = useId()
  const reduce = useReducedMotion()
  const registrationRef = useRef<ServiceWorkerRegistration | undefined>(undefined)
  const [updating, setUpdating] = useState(false)
  const confirmRef = useRef<HTMLButtonElement>(null)

  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      registrationRef.current = registration
      // First check soon after register so a fresh Vercel deploy is noticed
      // without waiting for the full interval (CDN must not cache sw.js).
      void registration?.update()
    },
  })

  useEffect(() => {
    const check = () => {
      void registrationRef.current?.update()
    }

    const intervalId = window.setInterval(check, UPDATE_CHECK_MS)

    const onVisible = () => {
      if (document.visibilityState === 'visible') check()
    }
    const onFocus = () => check()
    const onOnline = () => check()

    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onFocus)
    window.addEventListener('online', onOnline)

    return () => {
      window.clearInterval(intervalId)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('online', onOnline)
    }
  }, [])

  useEffect(() => {
    if (!needRefresh) return
    const root = document.documentElement
    root.classList.add('is-scroll-locked')
    confirmRef.current?.focus()
    return () => {
      root.classList.remove('is-scroll-locked')
    }
  }, [needRefresh])

  function handleUpdate() {
    if (updating) return
    setUpdating(true)
    void updateServiceWorker(true)
  }

  return (
    <AnimatePresence>
      {needRefresh ? (
        <motion.div
          className="update-prompt-overlay"
          role="presentation"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduce ? undefined : { opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.28, ease: 'easeOut' }}
        >
          <motion.div
            className="update-prompt"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descId}
            initial={reduce ? false : { opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: 10, scale: 0.98 }}
            transition={reduce ? { duration: 0 } : softSpring}
          >
            <div className="update-prompt-mark" aria-hidden>
              <AppIcon className="update-prompt-logo" />
              <span className="update-prompt-badge">
                <RefreshCw size={14} strokeWidth={2.4} />
              </span>
            </div>

            <h2 id={titleId}>Update required</h2>
            <p id={descId}>
              A newer version of Daniel is ready. Update now to keep using the
              app with the latest fixes and features.
            </p>

            <button
              ref={confirmRef}
              type="button"
              className="primary-btn update-prompt-btn"
              onClick={handleUpdate}
              disabled={updating}
              aria-busy={updating}
            >
              <RefreshCw
                size={17}
                strokeWidth={2.25}
                aria-hidden
                className={updating ? 'update-prompt-spin' : undefined}
              />
              {updating ? 'Updating…' : 'Update now'}
            </button>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
