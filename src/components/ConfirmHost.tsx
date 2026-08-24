import { useEffect, useState } from 'react'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import {
  subscribeConfirm,
  type ConfirmOptions,
} from '@/lib/notify'

/** Renders the shared modal for `notifyConfirm` calls. */
export function ConfirmHost() {
  const [options, setOptions] = useState<ConfirmOptions | null>(null)

  useEffect(() => subscribeConfirm(setOptions), [])

  return (
    <ConfirmDialog
      open={Boolean(options)}
      title={options?.title ?? ''}
      description={options?.description}
      confirmLabel={options?.confirmLabel}
      cancelLabel={options?.cancelLabel}
      danger={options?.danger}
      onConfirm={() => {
        const run = options?.onConfirm
        setOptions(null)
        run?.()
      }}
      onCancel={() => setOptions(null)}
    />
  )
}
