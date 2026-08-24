import type { MobileTab } from '@/types'

const ROUTABLE_TABS: ReadonlySet<string> = new Set([
  'home',
  'budget',
  'activity',
  'plan',
  'more',
  'accounts',
  'reports',
])

export function isRoutableTab(value: string): value is MobileTab {
  return ROUTABLE_TABS.has(value)
}

/** Read tab from `?tab=` or `#tab` / `#/tab`. */
export function parseLocationTab(
  search = typeof window !== 'undefined' ? window.location.search : '',
  hash = typeof window !== 'undefined' ? window.location.hash : '',
): MobileTab | null {
  try {
    const fromQuery = new URLSearchParams(search).get('tab')
    if (fromQuery && isRoutableTab(fromQuery)) return fromQuery
  } catch {
    /* ignore */
  }

  const raw = hash.replace(/^#\/?/, '').split(/[/?&]/)[0]?.trim()
  if (raw && isRoutableTab(raw)) return raw
  return null
}

/** Keep the address bar in sync without adding history entries. */
export function writeLocationTab(tab: MobileTab) {
  if (typeof window === 'undefined') return
  try {
    const url = new URL(window.location.href)
    if (isRoutableTab(tab) && tab !== 'home') {
      url.searchParams.set('tab', tab)
    } else {
      url.searchParams.delete('tab')
    }
    url.hash = ''
    const next = `${url.pathname}${url.search}${url.hash}`
    const current = `${window.location.pathname}${window.location.search}${window.location.hash}`
    if (next === current) return
    const prev =
      window.history.state && typeof window.history.state === 'object'
        ? window.history.state
        : {}
    window.history.replaceState(
      { ...prev, danielGuard: true, tab },
      '',
      next,
    )
  } catch {
    /* ignore */
  }
}
