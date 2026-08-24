import { useEffect, useState } from 'react'
import { syncBrowserChrome } from '@/lib/appIcon'
import { DEFAULT_COLOR_PALETTE } from '@/lib/themes'
import type { ColorPalette, ThemeMode } from '@/types'

function getSystemTheme(): 'light' | 'dark' {
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

export function resolveTheme(mode: ThemeMode): 'light' | 'dark' {
  return mode === 'system' ? getSystemTheme() : mode
}

export function applyTheme(
  mode: ThemeMode,
  palette: ColorPalette = DEFAULT_COLOR_PALETTE,
) {
  const resolved = resolveTheme(mode)
  const root = document.documentElement
  root.setAttribute('data-theme', resolved)
  root.setAttribute('data-palette', palette)
  root.style.colorScheme = resolved
  syncBrowserChrome()
}

export function useTheme(
  mode: ThemeMode,
  palette: ColorPalette,
  onChange: (mode: ThemeMode) => void,
) {
  const [resolved, setResolved] = useState<'light' | 'dark'>(() =>
    resolveTheme(mode),
  )

  useEffect(() => {
    applyTheme(mode, palette)
    setResolved(resolveTheme(mode))

    if (mode !== 'system') return

    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onMedia = () => {
      applyTheme('system', palette)
      setResolved(getSystemTheme())
    }
    mq.addEventListener('change', onMedia)
    return () => mq.removeEventListener('change', onMedia)
  }, [mode, palette])

  return { mode, palette, resolved, setTheme: onChange }
}
