import type { ColorPalette } from '@/types'

export interface PaletteMeta {
  id: ColorPalette
  label: string
  /** Accent used in picker swatches */
  swatch: string
  /** Light-mode surface hint for picker preview */
  previewBg: string
}

/** Curated palettes — each has full light + dark tokens in CSS. */
export const COLOR_PALETTES: readonly PaletteMeta[] = [
  {
    id: 'crimson',
    label: 'Crimson',
    swatch: '#c62828',
    previewBg: '#f7f2f2',
  },
  {
    id: 'ocean',
    label: 'Ocean',
    swatch: '#2563eb',
    previewBg: '#f0f4fa',
  },
  {
    id: 'forest',
    label: 'Forest',
    swatch: '#2f6b3a',
    previewBg: '#f2f6f2',
  },
  {
    id: 'amber',
    label: 'Amber',
    swatch: '#c27803',
    previewBg: '#f8f4ec',
  },
  {
    id: 'slate',
    label: 'Slate',
    swatch: '#475569',
    previewBg: '#f3f4f6',
  },
  {
    id: 'rose',
    label: 'Rose',
    swatch: '#be123c',
    previewBg: '#faf2f4',
  },
  {
    id: 'violet',
    label: 'Violet',
    swatch: '#7c3aed',
    previewBg: '#f5f2fa',
  },
  {
    id: 'teal',
    label: 'Teal',
    swatch: '#0d9488',
    previewBg: '#f0f7f6',
  },
  {
    id: 'coral',
    label: 'Coral',
    swatch: '#ea580c',
    previewBg: '#faf4f0',
  },
  {
    id: 'indigo',
    label: 'Indigo',
    swatch: '#4f46e5',
    previewBg: '#f2f2f8',
  },
  {
    id: 'fuchsia',
    label: 'Fuchsia',
    swatch: '#c026d3',
    previewBg: '#faf2f9',
  },
  {
    id: 'sky',
    label: 'Sky',
    swatch: '#0284c7',
    previewBg: '#f0f6fa',
  },
] as const

export const DEFAULT_COLOR_PALETTE: ColorPalette = 'crimson'

const PALETTE_IDS = new Set(COLOR_PALETTES.map((p) => p.id))

export function isColorPalette(value: unknown): value is ColorPalette {
  return typeof value === 'string' && PALETTE_IDS.has(value as ColorPalette)
}

export function paletteLabel(id: ColorPalette): string {
  return COLOR_PALETTES.find((p) => p.id === id)?.label ?? 'Crimson'
}
