import type { ColorPalette } from '@/types'
import { DEFAULT_COLOR_PALETTE, isColorPalette } from '@/lib/themes'

/** Rising bars + coin — Budget Tracker mark on black plate. */
export function buildAppIconSvg(accent: string, _fg?: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">
  <rect width="512" height="512" rx="96" fill="#000000"/>
  <rect x="112" y="276" width="72" height="112" rx="20" fill="${accent}"/>
  <rect x="208" y="208" width="72" height="180" rx="20" fill="${accent}"/>
  <rect x="304" y="140" width="72" height="248" rx="20" fill="${accent}"/>
  <circle cx="376" cy="140" r="64" fill="${accent}"/>
  <rect x="352" y="128" width="48" height="24" rx="12" fill="#000000"/>
</svg>`
}


function readToken(name: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim()
  return value || fallback
}

function readPalette(): ColorPalette {
  const raw = document.documentElement.getAttribute('data-palette')
  return isColorPalette(raw) ? raw : DEFAULT_COLOR_PALETTE
}

function upsertIconLink(rel: string, href: string, type?: string) {
  let link = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
  if (!link) {
    link = document.createElement('link')
    link.rel = rel
    document.head.appendChild(link)
  }
  if (type) link.type = type
  if (link.href !== new URL(href, document.baseURI).href) {
    link.href = href
  }
}

function setThemeColor(color: string) {
  document
    .querySelectorAll('meta[name="theme-color"]')
    .forEach((el) => el.remove())
  const meta = document.createElement('meta')
  meta.name = 'theme-color'
  meta.content = color
  document.head.appendChild(meta)
}

/**
 * Point the install manifest at the palette-specific icons.
 * Chrome Android re-fetches this and can update the home-screen icon
 * when icon URLs change (after the app is closed; may take a while).
 */
function syncWebManifest(palette: ColorPalette) {
  const href = `/manifests/${palette}.webmanifest`
  let link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]')
  if (!link) {
    link = document.createElement('link')
    link.rel = 'manifest'
    document.head.appendChild(link)
  }
  const next = new URL(href, document.baseURI).href
  if (link.href !== next) {
    link.href = href
  }
}

/**
 * Sync tab favicon, theme-color, apple-touch-icon, and install manifest
 * to the active palette. Call after `data-theme` / `data-palette` are set.
 */
export function syncBrowserChrome() {
  if (typeof document === 'undefined') return

  const accent = readToken('--accent', '#dc2626')
  const bg = readToken('--bg', '#0c0808')
  const palette = readPalette()

  const svg = buildAppIconSvg(accent)
  const faviconHref = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`

  upsertIconLink('icon', faviconHref, 'image/svg+xml')
  // Static PNG so “Add to Home Screen” / iOS picks up the palette color.
  upsertIconLink('apple-touch-icon', `/pwa-icons/${palette}-192.png`)
  setThemeColor(bg)
  syncWebManifest(palette)
}
