import { motion } from 'framer-motion'
import { Monitor, Moon, Sun } from 'lucide-react'
import { softSpring } from '@/lib/motion'
import type { ThemeMode } from '@/types'

interface ThemeToggleProps {
  mode: ThemeMode
  onChange: (mode: ThemeMode) => void
}

const OPTIONS: { mode: ThemeMode; label: string; icon: typeof Sun }[] = [
  { mode: 'light', label: 'Light', icon: Sun },
  { mode: 'dark', label: 'Dark', icon: Moon },
  { mode: 'system', label: 'System', icon: Monitor },
]

export function ThemeToggle({ mode, onChange }: ThemeToggleProps) {
  return (
    <div className="theme-toggle" role="group" aria-label="Color theme">
      {OPTIONS.map(({ mode: value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          className={mode === value ? 'active' : ''}
          onClick={() => onChange(value)}
          aria-label={label}
          aria-pressed={mode === value}
          title={label}
        >
          {mode === value && (
            <motion.span
              className="theme-active-bg"
              layoutId="theme-active"
              transition={softSpring}
            />
          )}
          <Icon size={15} strokeWidth={2} className="theme-icon" />
        </button>
      ))}
    </div>
  )
}
