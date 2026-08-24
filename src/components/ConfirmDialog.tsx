import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { dialogTransition } from '@/lib/motion'

interface ConfirmDialogProps {
  open: boolean
  title: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null)
  const reduce = useReducedMotion()

  useEffect(() => {
    if (!open) return
    const frame = window.requestAnimationFrame(() => {
      cancelRef.current?.focus({ preventScroll: true })
    })

    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onCancel])

  if (typeof document === 'undefined') return null

  // Portal to body so z-index wins over bottom sheets (also portaled to body).
  // ConfirmHost lives inside .app-shell { isolation: isolate }, which would
  // otherwise trap the overlay under the sheet.
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="confirm-dialog-overlay"
          role="presentation"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={reduce ? { duration: 0 } : dialogTransition}
          onClick={onCancel}
        >
          <motion.div
            className="confirm-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
            aria-describedby={description ? 'confirm-dialog-desc' : undefined}
            initial={reduce ? false : { opacity: 0, y: 10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: 6, scale: 0.98 }}
            transition={reduce ? { duration: 0 } : dialogTransition}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="confirm-dialog-title">{title}</h2>
            {description && (
              <p id="confirm-dialog-desc">{description}</p>
            )}
            <div className="confirm-dialog-actions">
              <button
                ref={cancelRef}
                type="button"
                className="secondary-btn"
                onClick={onCancel}
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                className={danger ? 'primary-btn danger-btn' : 'primary-btn'}
                onClick={onConfirm}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
