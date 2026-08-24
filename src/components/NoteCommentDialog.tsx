import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { dialogTransition } from '@/lib/motion'

interface NoteCommentDialogProps {
  open: boolean
  value: string
  title?: string
  maxLength?: number
  onConfirm: (value: string) => void
  onCancel: () => void
}

export function NoteCommentDialog({
  open,
  value,
  title = 'Add a comment',
  maxLength = 80,
  onConfirm,
  onCancel,
}: NoteCommentDialogProps) {
  const titleId = useId()
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState(value)
  const reduce = useReducedMotion()

  useEffect(() => {
    if (!open) return
    setDraft(value)
    const id = window.setTimeout(() => {
      inputRef.current?.focus()
      inputRef.current?.select()
    }, 40)
    return () => window.clearTimeout(id)
  }, [open, value])

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onCancel])

  if (typeof document === 'undefined') return null

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="note-dialog-overlay"
          role="presentation"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={reduce ? { duration: 0 } : dialogTransition}
          onClick={onCancel}
        >
          <motion.div
            className="note-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={reduce ? false : { opacity: 0, y: 10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: 6, scale: 0.98 }}
            transition={reduce ? { duration: 0 } : dialogTransition}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id={titleId}>{title}</h2>

            <label className="note-dialog-field" htmlFor={inputId}>
              <span>Comment</span>
              <input
                ref={inputRef}
                id={inputId}
                type="text"
                value={draft}
                maxLength={maxLength}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    onConfirm(draft.trim())
                  }
                }}
                autoComplete="off"
                enterKeyHint="done"
              />
            </label>

            <div className="note-dialog-actions">
              <button type="button" className="secondary-btn" onClick={onCancel}>
                Cancel
              </button>
              <button
                type="button"
                className="primary-btn"
                onClick={() => onConfirm(draft.trim())}
              >
                OK
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
