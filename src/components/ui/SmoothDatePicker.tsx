import * as Popover from '@radix-ui/react-popover'
import { format, parseISO, isValid } from 'date-fns'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { DayPicker } from 'react-day-picker'
import { todayISO } from '@/lib/format'

interface SmoothDatePickerProps {
  value: string
  onChange: (isoDate: string) => void
  required?: boolean
  /** Inclusive minimum YYYY-MM-DD */
  min?: string
  /** Inclusive maximum YYYY-MM-DD */
  max?: string
  'aria-label'?: string
}

function parseDay(iso?: string) {
  if (!iso) return undefined
  const d = parseISO(iso)
  return isValid(d) ? d : undefined
}

export function SmoothDatePicker({
  value,
  onChange,
  required,
  min,
  max,
  'aria-label': ariaLabel,
}: SmoothDatePickerProps) {
  const [open, setOpen] = useState(false)

  const selected = useMemo(() => parseDay(value), [value])
  const minDate = useMemo(() => parseDay(min), [min])
  const maxDate = useMemo(() => parseDay(max), [max])

  const label = selected ? format(selected, 'MMM d, yyyy') : 'Pick a date'

  const disabled = useMemo(() => {
    if (!minDate && !maxDate) return undefined
    return [
      ...(minDate ? [{ before: minDate }] : []),
      ...(maxDate ? [{ after: maxDate }] : []),
    ]
  }, [minDate, maxDate])

  return (
    <div className="smooth-field">
      <Popover.Root open={open} onOpenChange={setOpen} modal={false}>
        <Popover.Trigger asChild>
          <button
            type="button"
            className={`smooth-trigger ${!selected ? 'is-placeholder' : ''}`}
            aria-label={ariaLabel ?? 'Choose date'}
          >
            <span>{label}</span>
            <CalendarDays
              size={16}
              strokeWidth={2}
              className="smooth-trigger-icon"
            />
          </button>
        </Popover.Trigger>

        <Popover.Portal>
          <Popover.Content
            className="smooth-popover"
            sideOffset={6}
            align="start"
            collisionPadding={12}
          >
            <DayPicker
              mode="single"
              selected={selected}
              defaultMonth={selected}
              animate
              disabled={disabled}
              onSelect={(day) => {
                if (!day) return
                onChange(format(day, 'yyyy-MM-dd'))
                setOpen(false)
              }}
              today={parseISO(todayISO())}
              showOutsideDays
              components={{
                Chevron: ({ orientation, ...props }) =>
                  orientation === 'left' ? (
                    <ChevronLeft size={16} strokeWidth={2} {...props} />
                  ) : (
                    <ChevronRight size={16} strokeWidth={2} {...props} />
                  ),
              }}
            />
            <Popover.Arrow className="smooth-popover-arrow" />
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>

      {required && (
        <input
          tabIndex={-1}
          aria-hidden
          className="smooth-native-required"
          value={value}
          onChange={() => undefined}
          required
        />
      )}
    </div>
  )
}
