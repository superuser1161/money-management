import {
  Calendar,
  CalendarDays,
  CalendarRange,
  Infinity,
} from 'lucide-react'
import { useState } from 'react'
import { BottomSheet } from '@/components/BottomSheet'
import { SmoothDatePicker } from '@/components/ui/SmoothDatePicker'
import {
  type TimeRange,
  type TimeRangePreset,
  timeRangeOptionHint,
} from '@/lib/timeRange'
import { todayISO } from '@/lib/format'

interface TimeIntervalSheetProps {
  open: boolean
  value: TimeRange
  onClose: () => void
  onChange: (range: TimeRange) => void
}

const PRESETS: {
  preset: TimeRangePreset
  label: string
  icon: typeof Calendar
  wide?: boolean
}[] = [
  { preset: 'range', label: 'Select date range', icon: CalendarRange, wide: true },
  { preset: 'all', label: 'All time', icon: Infinity },
  { preset: 'day', label: 'Choose a day', icon: Calendar },
  { preset: 'week', label: 'Week', icon: CalendarDays },
  { preset: 'today', label: 'Today', icon: Calendar },
  { preset: 'year', label: 'Year', icon: Calendar },
  { preset: 'month', label: 'Month', icon: CalendarDays },
]

export function TimeIntervalSheet({
  open,
  value,
  onClose,
  onChange,
}: TimeIntervalSheetProps) {
  const [step, setStep] = useState<'menu' | 'day' | 'range'>('menu')
  const [pickDay, setPickDay] = useState(value.customDay ?? todayISO())
  const [from, setFrom] = useState(value.from ?? todayISO())
  const [to, setTo] = useState(value.to ?? todayISO())

  function close() {
    setStep('menu')
    onClose()
  }

  function applyPreset(preset: TimeRangePreset) {
    const anchor = value.anchorDate || todayISO()
    if (preset === 'day') {
      setPickDay(value.customDay ?? value.anchorDate ?? todayISO())
      setStep('day')
      return
    }
    if (preset === 'range') {
      const start = value.from ?? value.anchorDate ?? todayISO()
      const end = value.to ?? start
      setFrom(start)
      setTo(end)
      setStep('range')
      return
    }
    onChange({
      preset,
      anchorDate: preset === 'today' ? todayISO() : anchor,
    })
    close()
  }

  return (
    <BottomSheet
      open={open}
      title={step === 'menu' ? 'Time interval' : step === 'day' ? 'Choose a day' : 'Date range'}
      onClose={close}
    >
      {step === 'menu' && (
        <div className="time-interval-sheet">
          <div className="time-interval-grid">
            {PRESETS.map((item) => {
              const Icon = item.icon
              const active = value.preset === item.preset
              return (
                <button
                  key={item.preset}
                  type="button"
                  className={`time-interval-option ${item.wide ? 'is-wide' : ''} ${active ? 'is-active' : ''}`}
                  onClick={() => applyPreset(item.preset)}
                >
                  <span className="time-interval-option-icon" aria-hidden>
                    <Icon size={18} strokeWidth={2} />
                  </span>
                  <span className="time-interval-option-copy">
                    <span className="time-interval-option-label">{item.label}</span>
                    <span className="time-interval-option-hint">
                      {timeRangeOptionHint(item.preset)}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
          <button
            type="button"
            className="secondary-btn full-btn time-interval-cancel"
            onClick={close}
          >
            Cancel
          </button>
        </div>
      )}

      {step === 'day' && (
        <form
          className="time-interval-form"
          onSubmit={(e) => {
            e.preventDefault()
            if (!pickDay) return
            onChange({
              preset: 'day',
              anchorDate: pickDay,
              customDay: pickDay,
            })
            close()
          }}
        >
          <label className="full">
            <span>Date</span>
            <SmoothDatePicker
              value={pickDay}
              onChange={setPickDay}
              required
              aria-label="Choose a day"
            />
          </label>
          <div className="time-interval-form-actions">
            <button type="button" className="secondary-btn" onClick={() => setStep('menu')}>
              Back
            </button>
            <button type="submit" className="primary-btn">
              Apply
            </button>
          </div>
        </form>
      )}

      {step === 'range' && (
        <form
          className="time-interval-form"
          onSubmit={(e) => {
            e.preventDefault()
            if (!from || !to) return
            const start = from <= to ? from : to
            const end = from <= to ? to : from
            onChange({
              preset: 'range',
              anchorDate: start,
              from: start,
              to: end,
            })
            close()
          }}
        >
          <label className="full">
            <span>From</span>
            <SmoothDatePicker
              value={from}
              onChange={(next) => {
                setFrom(next)
                if (to && next > to) setTo(next)
              }}
              max={to || undefined}
              required
              aria-label="From date"
            />
          </label>
          <label className="full">
            <span>To</span>
            <SmoothDatePicker
              value={to}
              onChange={(next) => {
                setTo(next)
                if (from && next < from) setFrom(next)
              }}
              min={from || undefined}
              required
              aria-label="To date"
            />
          </label>
          <div className="time-interval-form-actions">
            <button type="button" className="secondary-btn" onClick={() => setStep('menu')}>
              Back
            </button>
            <button type="submit" className="primary-btn">
              Apply
            </button>
          </div>
        </form>
      )}
    </BottomSheet>
  )
}
