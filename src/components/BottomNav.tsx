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

export type { MobileTab }

interface BottomNavProps {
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

export function BottomNav({ active, onChange }: BottomNavProps) {
  const highlighted = highlightTab(active)

  return (
    <nav className="bottom-nav" aria-label="Main">
      {TABS.map(({ id, label, icon: Icon }) => {
        const isActive = highlighted === id
        return (
          <button
            key={id}
            type="button"
            className={`bottom-nav-item ${isActive ? 'is-active' : ''}`}
            onClick={() => onChange(id)}
            aria-current={isActive ? 'page' : undefined}
          >
            {isActive && (
              <motion.span
                className="bottom-nav-pill"
                layoutId="bottom-nav-pill"
                transition={softSpring}
              />
            )}
            <span className="bottom-nav-icon">
              <Icon
                size={20}
                strokeWidth={isActive ? 2.2 : 1.85}
                aria-hidden
              />
            </span>
            <span className="bottom-nav-label">{label}</span>
          </button>
        )
      })}
    </nav>
  )
}
