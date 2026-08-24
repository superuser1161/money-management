import { motion } from 'framer-motion'
import { CalendarRange, ChevronLeft, ChevronRight } from 'lucide-react'
import { softSpring } from '@/lib/motion'
import {
  shiftTimeRange,
  timeRangeNavEnabled,
  timeRangePeriodLabel,
  type TimeRange,
} from '@/lib/timeRange'

interface ActivityPeriodBarProps {
  range: TimeRange
  onChange: (range: TimeRange) => void
  onOpenPicker: () => void
}

export function ActivityPeriodBar({
  range,
  onChange,
  onOpenPicker,
}: ActivityPeriodBarProps) {
  const navEnabled = timeRangeNavEnabled(range.preset)
  const label = timeRangePeriodLabel(range)

  return (
    <div className="activity-period-bar" role="group" aria-label="Time interval">
      <motion.button
        type="button"
        className="icon-btn"
        disabled={!navEnabled}
        onClick={() => onChange(shiftTimeRange(range, -1))}
        aria-label="Previous period"
        whileTap={navEnabled ? { scale: 0.92 } : undefined}
        transition={softSpring}
      >
        <ChevronLeft size={18} strokeWidth={2} />
      </motion.button>

      <button
        type="button"
        className="activity-period-label"
        onClick={onOpenPicker}
        aria-label={`Time interval: ${label}. Tap to change.`}
      >
        <CalendarRange size={15} strokeWidth={2} aria-hidden />
        <span>{label}</span>
      </button>

      <motion.button
        type="button"
        className="icon-btn"
        disabled={!navEnabled}
        onClick={() => onChange(shiftTimeRange(range, 1))}
        aria-label="Next period"
        whileTap={navEnabled ? { scale: 0.92 } : undefined}
        transition={softSpring}
      >
        <ChevronRight size={18} strokeWidth={2} />
      </motion.button>
    </div>
  )
}
