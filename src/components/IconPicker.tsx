import {
  CATEGORY_ICON_KEYS,
  CategoryIconView,
  type CategoryIcon,
} from '@/lib/categoryIcons'

interface IconPickerProps {
  value: CategoryIcon
  onChange: (icon: CategoryIcon) => void
}

export function IconPicker({ value, onChange }: IconPickerProps) {
  return (
    <div className="icon-picker" role="listbox" aria-label="Category icon">
      {CATEGORY_ICON_KEYS.map((key) => (
        <button
          key={key}
          type="button"
          role="option"
          aria-selected={value === key}
          className={`icon-picker-btn ${value === key ? 'active' : ''}`}
          onClick={() => onChange(key)}
          title={key}
        >
          <CategoryIconView name={key} size={16} />
        </button>
      ))}
    </div>
  )
}
