import * as Popover from '@radix-ui/react-popover'
import { Check, ChevronDown } from 'lucide-react'
import { useId, useRef, useState, type KeyboardEvent } from 'react'
import {
  CategoryIconView,
  type CategoryIcon,
} from '@/lib/categoryIcons'

export interface SelectOption {
  value: string
  label: string
  icon?: CategoryIcon
  /** Solid color swatch (e.g. account color) */
  color?: string
  /** Optional avatar image (e.g. account icon). */
  imageDataUrl?: string
  /** Built-in decorative mark (e.g. all-accounts composite). */
  mark?: 'all-accounts'
}

interface SmoothSelectProps {
  value: string
  onChange: (value: string) => void
  options: SelectOption[]
  placeholder?: string
  required?: boolean
  'aria-label'?: string
}

function OptionChrome({ option }: { option: SelectOption }) {
  return (
    <>
      {option.mark === 'all-accounts' ? (
        <span className="select-swatch select-swatch-all" aria-hidden>
          <span />
          <span />
          <span />
          <span />
        </span>
      ) : option.imageDataUrl ? (
        <img
          className="select-swatch select-swatch-image"
          src={option.imageDataUrl}
          alt=""
          aria-hidden
        />
      ) : (
        option.color && (
          <span
            className="select-swatch"
            style={{ background: option.color }}
            aria-hidden
          />
        )
      )}
      {option.icon && <CategoryIconView name={option.icon} size={15} />}
    </>
  )
}

export function SmoothSelect({
  value,
  onChange,
  options,
  placeholder = 'Select…',
  required,
  'aria-label': ariaLabel,
}: SmoothSelectProps) {
  const id = useId()
  const listId = `${id}-list`
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])
  const selected = options.find((o) => o.value === value)

  function pick(next: string) {
    onChange(next)
    setOpen(false)
  }

  function focusItem(index: number) {
    const clamped = Math.max(0, Math.min(options.length - 1, index))
    setActiveIndex(clamped)
    itemRefs.current[clamped]?.focus()
  }

  function onOpenChange(next: boolean) {
    setOpen(next)
    if (next) {
      const selectedIndex = options.findIndex((o) => o.value === value)
      setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0)
    } else {
      setActiveIndex(-1)
    }
  }

  function onListKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (options.length === 0) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      focusItem(activeIndex < 0 ? 0 : activeIndex + 1)
      return
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      focusItem(activeIndex < 0 ? options.length - 1 : activeIndex - 1)
      return
    }
    if (e.key === 'Home') {
      e.preventDefault()
      focusItem(0)
      return
    }
    if (e.key === 'End') {
      e.preventDefault()
      focusItem(options.length - 1)
      return
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      const option = options[activeIndex]
      if (option) pick(option.value)
    }
  }

  return (
    <div className="smooth-field">
      {/*
        Popover + modal={false}: Radix Select always mounts react-remove-scroll,
        which adds body margin/overflow and shakes the layout on open/close.
      */}
      <Popover.Root open={open} onOpenChange={onOpenChange} modal={false}>
        <Popover.Trigger asChild>
          <button
            type="button"
            id={id}
            className={`smooth-trigger ${!selected ? 'is-placeholder' : ''}`}
            aria-label={ariaLabel}
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={listId}
            data-state={open ? 'open' : 'closed'}
          >
            <span className="smooth-value">
              {selected && <OptionChrome option={selected} />}
              <span className={selected ? undefined : 'smooth-placeholder'}>
                {selected?.label ?? placeholder}
              </span>
            </span>
            <span className="smooth-trigger-icon" aria-hidden>
              <ChevronDown size={16} strokeWidth={2} />
            </span>
          </button>
        </Popover.Trigger>

        <Popover.Portal>
          <Popover.Content
            className="smooth-content"
            sideOffset={6}
            align="start"
            collisionPadding={12}
            onOpenAutoFocus={(e) => {
              e.preventDefault()
              const selectedIndex = options.findIndex((o) => o.value === value)
              const index = selectedIndex >= 0 ? selectedIndex : 0
              // Defer so refs are mounted.
              requestAnimationFrame(() => focusItem(index))
            }}
            onCloseAutoFocus={(e) => e.preventDefault()}
          >
            <div
              id={listId}
              className="smooth-viewport"
              role="listbox"
              aria-label={ariaLabel ?? placeholder}
              onKeyDown={onListKeyDown}
            >
              {options.map((option, index) => {
                const checked = option.value === value
                return (
                  <button
                    key={option.value}
                    ref={(el) => {
                      itemRefs.current[index] = el
                    }}
                    type="button"
                    role="option"
                    aria-selected={checked}
                    tabIndex={activeIndex === index ? 0 : -1}
                    className={`smooth-item ${checked ? 'is-checked' : ''} ${
                      activeIndex === index ? 'is-active' : ''
                    }`}
                    data-state={checked ? 'checked' : 'unchecked'}
                    onClick={() => pick(option.value)}
                    onMouseEnter={() => setActiveIndex(index)}
                  >
                    <span className="smooth-item-main">
                      <OptionChrome option={option} />
                      <span>{option.label}</span>
                    </span>
                    {checked && (
                      <span className="smooth-item-check" aria-hidden>
                        <Check size={14} strokeWidth={2.5} />
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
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
