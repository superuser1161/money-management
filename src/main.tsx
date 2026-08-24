import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import 'react-day-picker/style.css'
import './index.css'
import App from './App.tsx'
import { NotFoundScreen } from '@/components/NotFoundScreen'
import { syncBrowserChrome } from '@/lib/appIcon'

// Favicon / theme-color follow the boot-script palette before React mounts.
syncBrowserChrome()

function normalizePath(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, '')
  return trimmed === '' ? '/' : trimmed
}

function Root() {
  const [path, setPath] = useState(() => normalizePath(window.location.pathname))

  if (path !== '/') {
    return (
      <NotFoundScreen
        onGoHome={() => {
          window.history.replaceState(null, '', '/')
          setPath('/')
        }}
      />
    )
  }

  return <App />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
