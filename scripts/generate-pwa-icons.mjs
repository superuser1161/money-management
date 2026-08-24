/**
 * Builds per-palette PWA icons + web manifests so home-screen icons
 * can follow the user's color palette (Chrome Android updates icons
 * when the linked manifest's icon URLs change).
 */
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Resvg } from '@resvg/resvg-js'

const root = path.dirname(fileURLToPath(new URL('.', import.meta.url)))
const outIcons = path.join(root, 'public', 'pwa-icons')
const outManifests = path.join(root, 'public', 'manifests')
const publicDir = path.join(root, 'public')

/** Accent budget mark on black plate — rising bars + coin. */
const PALETTES = [
  { id: 'crimson', accent: '#dc2626', fg: '#fff5f5', bg: '#0c0808' },
  { id: 'ocean', accent: '#2563eb', fg: '#f5f8ff', bg: '#0a0e14' },
  { id: 'forest', accent: '#2f6b3a', fg: '#f4fbf5', bg: '#090c09' },
  { id: 'amber', accent: '#c27803', fg: '#fffaf3', bg: '#0c0a07' },
  { id: 'slate', accent: '#475569', fg: '#f8fafc', bg: '#0a0c0e' },
  { id: 'rose', accent: '#be123c', fg: '#fff5f7', bg: '#0c0809' },
  { id: 'violet', accent: '#7c3aed', fg: '#f8f5ff', bg: '#0b090e' },
  { id: 'teal', accent: '#0d9488', fg: '#f2fffd', bg: '#080c0b' },
  { id: 'coral', accent: '#ea580c', fg: '#fff7f2', bg: '#0c0907' },
  { id: 'indigo', accent: '#4f46e5', fg: '#f4f3ff', bg: '#090a0f' },
  { id: 'fuchsia', accent: '#c026d3', fg: '#fef5ff', bg: '#0c080b' },
  { id: 'sky', accent: '#0284c7', fg: '#f2f9ff', bg: '#080b0e' },
]

/** Rising bars + coin — unique Budget Tracker mark (viewBox 512). */
function markShapes(accent) {
  return `
  <rect x="112" y="276" width="72" height="112" rx="20" fill="${accent}"/>
  <rect x="208" y="208" width="72" height="180" rx="20" fill="${accent}"/>
  <rect x="304" y="140" width="72" height="248" rx="20" fill="${accent}"/>
  <circle cx="376" cy="140" r="64" fill="${accent}"/>
  <rect x="352" y="128" width="48" height="24" rx="12" fill="#000000"/>`
}

function anyIconSvg(accent) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">
  <rect width="512" height="512" rx="96" fill="#000000"/>
  ${markShapes(accent)}
</svg>`
}

function maskableIconSvg(accent) {
  // Safe zone ~80%: scale mark slightly inward on full-bleed black plate
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">
  <rect width="512" height="512" fill="#000000"/>
  <g transform="translate(51.2 51.2) scale(0.8)">
    ${markShapes(accent)}
  </g>
</svg>`
}

function renderPng(svg, size) {
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: size },
  })
  return resvg.render().asPng()
}

function manifestFor(palette) {
  const base = `/pwa-icons/${palette.id}`
  return {
    id: '/',
    name: 'Budget Tracker',
    short_name: 'Budget Tracker',
    description: 'Personal budget tracker. Data stays on your device.',
    theme_color: palette.bg,
    background_color: palette.bg,
    display: 'standalone',
    orientation: 'portrait-primary',
    start_url: '/',
    scope: '/',
    lang: 'en',
    categories: ['finance', 'productivity'],
    icons: [
      {
        src: `${base}-192.png`,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: `${base}-512.png`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: `${base}-maskable-512.png`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  }
}

await mkdir(outIcons, { recursive: true })
await mkdir(outManifests, { recursive: true })

for (const palette of PALETTES) {
  const anySvg = anyIconSvg(palette.accent)
  const maskSvg = maskableIconSvg(palette.accent)

  await writeFile(
    path.join(outIcons, `${palette.id}-192.png`),
    renderPng(anySvg, 192),
  )
  await writeFile(
    path.join(outIcons, `${palette.id}-512.png`),
    renderPng(anySvg, 512),
  )
  await writeFile(
    path.join(outIcons, `${palette.id}-maskable-512.png`),
    renderPng(maskSvg, 512),
  )
  await writeFile(
    path.join(outManifests, `${palette.id}.webmanifest`),
    `${JSON.stringify(manifestFor(palette), null, 2)}\n`,
  )
  console.log(`✓ ${palette.id}`)
}

const crimsonAny = anyIconSvg('#dc2626')
const crimsonMask = maskableIconSvg('#dc2626')
await writeFile(path.join(publicDir, 'favicon.svg'), crimsonAny)
await writeFile(path.join(publicDir, 'logo.svg'), crimsonAny)
await writeFile(path.join(publicDir, 'pwa-maskable.svg'), crimsonMask)
await writeFile(path.join(publicDir, 'pwa-192x192.png'), renderPng(crimsonAny, 192))
await writeFile(path.join(publicDir, 'pwa-512x512.png'), renderPng(crimsonAny, 512))
await writeFile(
  path.join(publicDir, 'pwa-maskable-512x512.png'),
  renderPng(crimsonMask, 512),
)
await writeFile(
  path.join(publicDir, 'apple-touch-icon.png'),
  renderPng(crimsonAny, 180),
)

console.log(`Generated ${PALETTES.length} palette icon sets.`)
