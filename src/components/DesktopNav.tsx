import { motion } from 'framer-motion'
import {
  Home,
  LayoutDashboard,
  List,
  Settings,
  Target,
} from 'lucide-react'
import { softSpring } from '@/lib/motion'
import type { MobileTab } from '@/types'

interface DesktopNavProps {
  active: MobileTab
  onChange: (tab: MobileTab) => void
}

const TABS: {
  id: Exclude<MobileTab, 'add' | 'transfer' | 'accounts' | 'reports' | 'categories'>
  label: string
  icon: typeof Home
}[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'budget', label: 'Budget', icon: LayoutDashboard },
  { id: 'activity', label: 'Activity', icon: List },
  { id: 'plan', label: 'Plan', icon: Target },
  { id: 'more', label: 'More', icon: Settings },
]

function highlightTab(active: MobileTab): (typeof TABS)[number]['id'] {
  if (active === 'add') return 'budget'
  if (active === 'transfer' || active === 'accounts') return 'more'
  if (active === 'reports' || active === 'categories') return 'plan'
  if (
    active === 'home' ||
    active === 'budget' ||
    active === 'activity' ||
    active === 'plan' ||
    active === 'more'
  ) {
    return active
  }
  return 'home'
}

export function DesktopNav({ active, onChange }: DesktopNavProps) {
  const highlighted = highlightTab(active)

  return (
    <nav className="desktop-nav" aria-label="Main">
      {TABS.map(({ id, label, icon: Icon }) => {
        const isActive = highlighted === id
        return (
          <button
            key={id}
            type="button"
            className={`desktop-nav-item ${isActive ? 'is-active' : ''}`}
            onClick={() => onChange(id)}
            aria-current={isActive ? 'page' : undefined}
          >
            {isActive && (
              <motion.span
                className="desktop-nav-pill"
                layoutId="desktop-nav-pill"
                transition={softSpring}
              />
            )}
            <span className="desktop-nav-icon">
              <Icon
                size={16}
                strokeWidth={isActive ? 2.2 : 1.85}
                aria-hidden
              />
            </span>
            <span className="desktop-nav-label">{label}</span>
          </button>
        )
      })}
    </nav>
  )
}
