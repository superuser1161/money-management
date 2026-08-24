import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  useEffect,
  useId,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { useMediaQuery } from '@/hooks/useMediaQuery'

interface BottomSheetProps {
  open: boolean
  title?: string
  onClose: () => void
  children: ReactNode
}

const DISMISS_DISTANCE = 96
const DISMISS_VELOCITY = 0.85
const SHEET_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'

export function BottomSheet({
  open,
  title,
  onClose,
  children,
}: BottomSheetProps) {
  const titleId = useId()
  const reduce = useReducedMotion()
  const isDesktop = useMediaQuery('(min-width: 641px)')
  const sheetRef = useRef<HTMLDivElement>(null)
  const dragY = useRef(0)
  const dragStartY = useRef(0)
  const lastY = useRef(0)
  const lastTs = useRef(0)
  const velocity = useRef(0)
  const dragging = useRef(false)
  /** True after a drag fling — Framer exit should be instant (CSS already left). */
  const [dragExiting, setDragExiting] = useState(false)

  useEffect(() => {
    if (!open) return

    setDragExiting(false)

    // Light lock only — avoid body position:fixed (causes shake with selects / iOS).
    const html = document.documentElement
    html.classList.add('is-scroll-locked')

    const frame = window.requestAnimationFrame(() => {
      sheetRef.current?.focus({ preventScroll: true })
    })

    return () => {
      window.cancelAnimationFrame(frame)
      html.classList.remove('is-scroll-locked')
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key !== 'Escape') return
      if (document.querySelector('.note-dialog')) return
      if (document.querySelector('.confirm-dialog-overlay')) return
      onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  // Finish drag-dismiss: fling off-screen with CSS, then close (Framer exit skipped).
  useEffect(() => {
    if (!dragExiting) return

    const el = sheetRef.current
    if (!el || reduce) {
      onClose()
      return
    }

    el.style.transition = `transform 0.26s ${SHEET_EASE}`
    el.style.transform = 'translate3d(0, 110%, 0)'

    let closed = false
    const finish = () => {
      if (closed) return
      closed = true
      onClose()
    }

    el.addEventListener('transitionend', finish)
    const timer = window.setTimeout(finish, 300)
    return () => {
      el.removeEventListener('transitionend', finish)
      window.clearTimeout(timer)
    }
  }, [dragExiting, onClose, reduce])

  function setTranslate(y: number) {
    const el = sheetRef.current
    if (!el) return
    el.style.transition =
      y === 0 ? `transform 0.28s ${SHEET_EASE}` : 'none'
    el.style.transform = y ? `translate3d(0, ${y}px, 0)` : ''
  }

  function onHandlePointerDown(e: ReactPointerEvent<HTMLButtonElement>) {
    if (reduce || isDesktop || dragExiting) return
    dragging.current = true
    dragStartY.current = e.clientY
    lastY.current = e.clientY
    lastTs.current = e.timeStamp
    dragY.current = 0
    velocity.current = 0
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  function onHandlePointerMove(e: ReactPointerEvent<HTMLButtonElement>) {
    if (!dragging.current) return
    const next = Math.max(0, e.clientY - dragStartY.current)
    const dt = e.timeStamp - lastTs.current
    if (dt > 0) {
      velocity.current = (e.clientY - lastY.current) / dt
    }
    lastY.current = e.clientY
    lastTs.current = e.timeStamp
    dragY.current = next
    setTranslate(next)
  }

  function endDrag(e: ReactPointerEvent<HTMLButtonElement>) {
    if (!dragging.current) return
    dragging.current = false
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {
      /* already released */
    }

    if (dragY.current > DISMISS_DISTANCE || velocity.current > DISMISS_VELOCITY) {
      setDragExiting(true)
      return
    }
    setTranslate(0)
  }

  if (typeof document === 'undefined') return null

  const exitInstant = dragExiting || Boolean(reduce)

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="bottom-sheet-root" role="presentation">
          <motion.button
            type="button"
            className="bottom-sheet-backdrop"
            aria-label="Close"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: dragExiting ? 0 : 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: exitInstant ? 0.18 : 0.2 }}
            onClick={dragExiting ? undefined : onClose}
          />
          <motion.div
            ref={sheetRef}
            className="bottom-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            tabIndex={-1}
            initial={
              reduce
                ? false
                : isDesktop
                  ? { opacity: 0, y: 18, scale: 0.98 }
                  : { y: '100%' }
            }
            animate={
              isDesktop ? { opacity: 1, y: 0, scale: 1 } : { y: 0 }
            }
            exit={
              exitInstant
                ? { opacity: 0, transition: { duration: 0 } }
                : isDesktop
                  ? { opacity: 0, y: 12, scale: 0.98 }
                  : { y: '100%' }
            }
            transition={
              reduce
                ? { duration: 0 }
                : { type: 'tween', duration: 0.28, ease: [0.22, 1, 0.36, 1] }
            }
          >
            <button
              type="button"
              className="bottom-sheet-handle"
              aria-label={isDesktop ? 'Close' : 'Drag down to close'}
              onClick={isDesktop ? onClose : undefined}
              onPointerDown={onHandlePointerDown}
              onPointerMove={onHandlePointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
            >
              <span className="bottom-sheet-grabber" aria-hidden />
            </button>

            {title ? (
              <h2 id={titleId} className="bottom-sheet-title">
                {title}
              </h2>
            ) : null}

            <div className="bottom-sheet-body">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
