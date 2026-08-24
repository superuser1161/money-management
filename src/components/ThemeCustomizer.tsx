import { Check } from 'lucide-react'
import { COLOR_PALETTES } from '@/lib/themes'
import type { ColorPalette, ThemeMode } from '@/types'
import { ThemeToggle } from './ThemeToggle'

interface ThemeCustomizerProps {
  mode: ThemeMode
  palette: ColorPalette
  onSetMode: (mode: ThemeMode) => void
  onSetPalette: (palette: ColorPalette) => void
}

export function ThemeCustomizer({
  mode,
  palette,
  onSetMode,
  onSetPalette,
}: ThemeCustomizerProps) {
  return (
    <div className="theme-customizer">
      <div className="theme-pref-row">
        <div className="theme-pref-copy">
          <span className="theme-pref-label">Appearance</span>
          <span className="accounts-meta">Light, dark, or match system</span>
        </div>
        <ThemeToggle mode={mode} onChange={onSetMode} />
      </div>

      <div className="theme-palette-block">
        <div className="theme-pref-copy">
          <span className="theme-pref-label">Color palette</span>
          <span className="accounts-meta">
            Applies site-wide in both light and dark mode
          </span>
        </div>

        <div className="theme-palette-grid" role="listbox" aria-label="Color palette">
          {COLOR_PALETTES.map((item) => {
            const selected = palette === item.id
            return (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={selected}
                className={`theme-palette-card ${selected ? 'is-selected' : ''}`}
                onClick={() => onSetPalette(item.id)}
              >
                <span
                  className="theme-palette-preview"
                  style={{ background: item.previewBg }}
                  aria-hidden
                >
                  <span
                    className="theme-palette-swatch"
                    style={{ background: item.swatch }}
                  />
                  <span className="theme-palette-bars">
                    <span style={{ background: item.swatch, opacity: 0.35 }} />
                    <span style={{ background: item.swatch, opacity: 0.55 }} />
                    <span style={{ background: item.swatch, opacity: 0.85 }} />
                  </span>
                </span>
                <span className="theme-palette-meta">
                  <span className="theme-palette-name">{item.label}</span>
                  {selected ? (
                    <Check size={14} strokeWidth={2.5} className="theme-palette-check" />
                  ) : null}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
