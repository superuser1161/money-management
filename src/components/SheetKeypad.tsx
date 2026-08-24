import { Delete } from 'lucide-react'

interface SheetKeypadProps {
  value: string
  onChange: (next: string) => void
}

function appendDigit(current: string, digit: string) {
  if (digit === '.') {
    if (current.includes('.')) return current
    return current === '' ? '0.' : `${current}.`
  }
  if (current === '0' && digit !== '.') return digit
  if (current.length >= 12) return current
  return `${current}${digit}`
}

function backspace(current: string) {
  return current.slice(0, -1)
}

const KEYS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['.', '0', 'back'],
] as const

export function SheetKeypad({ value, onChange }: SheetKeypadProps) {
  return (
    <div className="sheet-keypad" role="group" aria-label="Amount keypad">
      {KEYS.map((row) => (
        <div key={row.join('-')} className="sheet-keypad-row">
          {row.map((key) =>
            key === 'back' ? (
              <button
                key={key}
                type="button"
                className="sheet-keypad-key is-action"
                aria-label="Delete"
                onClick={() => onChange(backspace(value))}
              >
                <Delete size={20} strokeWidth={2} />
              </button>
            ) : (
              <button
                key={key}
                type="button"
                className="sheet-keypad-key"
                onClick={() => onChange(appendDigit(value, key))}
              >
                {key}
              </button>
            ),
          )}
        </div>
      ))}
    </div>
  )
}
