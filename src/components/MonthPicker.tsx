import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { softSpring } from '@/lib/motion'
import { formatMonthLabel, shiftMonth } from '@/lib/format'

interface MonthPickerProps {
  monthKey: string
  onChange: (monthKey: string) => void
}

export function MonthPicker({ monthKey, onChange }: MonthPickerProps) {
  const reduce = useReducedMotion()

  return (
    <div className="month-picker" role="group" aria-label="Select month">
      <motion.button
        type="button"
        className="icon-btn"
        onClick={() => onChange(shiftMonth(monthKey, -1))}
        aria-label="Previous month"
        whileTap={{ scale: 0.92 }}
      >
        <ChevronLeft size={18} strokeWidth={2} />
      </motion.button>
      <div className="month-label-wrap">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={monthKey}
            className="month-label"
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -8 }}
            transition={softSpring}
          >
            {formatMonthLabel(monthKey)}
          </motion.span>
        </AnimatePresence>
      </div>
      <motion.button
        type="button"
        className="icon-btn"
        onClick={() => onChange(shiftMonth(monthKey, 1))}
        aria-label="Next month"
        whileTap={{ scale: 0.92 }}
      >
        <ChevronRight size={18} strokeWidth={2} />
      </motion.button>
    </div>
  )
}
