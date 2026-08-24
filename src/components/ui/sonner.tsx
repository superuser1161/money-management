import { Toaster as Sonner, type ToasterProps } from 'sonner'

type AppToasterProps = Omit<ToasterProps, 'theme'> & {
  theme?: 'light' | 'dark' | 'system'
}

/** shadcn-style Sonner toaster, themed for Daniel budget tracker */
export function Toaster({ theme = 'system', ...props }: AppToasterProps) {
  return (
    <Sonner
      theme={theme}
      className="toaster group"
      position="top-center"
      richColors
      closeButton
      toastOptions={{
        classNames: {
          toast: 'sonner-toast',
          title: 'sonner-title',
          description: 'sonner-description',
          actionButton: 'sonner-action',
          cancelButton: 'sonner-cancel',
          closeButton: 'sonner-close',
        },
      }}
      {...props}
    />
  )
}
