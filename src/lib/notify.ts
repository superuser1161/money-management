import { toast } from 'sonner'

export { toast }

export function notifySuccess(message: string, description?: string) {
  toast.success(message, description ? { description } : undefined)
}

export function notifyError(message: string, description?: string) {
  toast.error(message, description ? { description } : undefined)
}

export function notifyInfo(message: string, description?: string) {
  toast.message(message, description ? { description } : undefined)
}

export type ConfirmOptions = {
  title: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  /** Destructive action — red confirm button */
  danger?: boolean
  onConfirm: () => void
}

type ConfirmSubscriber = (options: ConfirmOptions | null) => void

let confirmSubscriber: ConfirmSubscriber | null = null

/** Used by ConfirmHost to render the modal confirm dialog. */
export function subscribeConfirm(subscriber: ConfirmSubscriber) {
  confirmSubscriber = subscriber
  return () => {
    if (confirmSubscriber === subscriber) confirmSubscriber = null
  }
}

/** Confirm action via modal dialog (ConfirmHost). */
export function notifyConfirm(options: ConfirmOptions) {
  if (!confirmSubscriber) {
    console.warn('ConfirmHost is not mounted; confirm skipped.')
    return
  }
  confirmSubscriber(options)
}
