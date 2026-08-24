import { Search, X } from 'lucide-react'
import { useMemo } from 'react'
import { categorySelectOptions } from '@/lib/categories'
import type { Category, TransactionType } from '@/types'
import { SmoothSelect } from './ui/SmoothSelect'

export type ActivityTypeFilter = 'all' | TransactionType

export interface ActivityFilterState {
  query: string
  type: ActivityTypeFilter
  categoryId: string
}

export const defaultActivityFilters = (): ActivityFilterState => ({
  query: '',
  type: 'all',
  categoryId: 'all',
})

interface ActivityFiltersProps {
  value: ActivityFilterState
  onChange: (next: ActivityFilterState) => void
  categories: Category[]
}

const TYPE_OPTIONS: {
  value: ActivityTypeFilter
  label: string
  short: string
}[] = [
  { value: 'all', label: 'All', short: 'All' },
  { value: 'expense', label: 'Expense', short: 'Exp' },
  { value: 'income', label: 'Income', short: 'Inc' },
  { value: 'transfer', label: 'Transfer', short: 'Move' },
  { value: 'adjustment', label: 'Adjust', short: 'Adj' },
]

export function ActivityFilters({
  value,
  onChange,
  categories,
}: ActivityFiltersProps) {
  const categoryOptions = useMemo(() => {
    const expense = categorySelectOptions(categories, 'expense')
    const income = categorySelectOptions(categories, 'income')
    return [
      { value: 'all', label: 'All categories' },
      ...expense,
      ...income,
    ]
  }, [categories])

  const hasActive =
    value.query.trim() !== '' ||
    value.type !== 'all' ||
    value.categoryId !== 'all'

  return (
    <div className="activity-filters">
      <label className="activity-search">
        <Search size={15} strokeWidth={2} aria-hidden />
        <input
          type="search"
          value={value.query}
          onChange={(e) => onChange({ ...value, query: e.target.value })}
          placeholder="Search note, payee, tags…"
          aria-label="Search transactions"
        />
        <button
          type="button"
          className={`activity-search-clear ${value.query ? 'is-visible' : ''}`}
          aria-label="Clear search"
          tabIndex={value.query ? 0 : -1}
          disabled={!value.query}
          onClick={() => onChange({ ...value, query: '' })}
        >
          <X size={14} strokeWidth={2} />
        </button>
      </label>

      <div className="activity-filter-block">
        <div className="activity-filter-head">
          <span className="activity-filter-label">Type</span>
          <button
            type="button"
            className="activity-clear-btn"
            disabled={!hasActive}
            onClick={() => onChange(defaultActivityFilters())}
          >
            Clear
          </button>
        </div>
        <div
          className="filter-chips activity-type-chips"
          role="group"
          aria-label="Transaction type"
        >
          {TYPE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className={`filter-chip ${value.type === opt.value ? 'is-active' : ''}`}
              onClick={() => onChange({ ...value, type: opt.value })}
              aria-pressed={value.type === opt.value}
            >
              <span className="filter-chip-full">{opt.label}</span>
              <span className="filter-chip-short" aria-hidden>
                {opt.short}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="activity-filter-block">
        <span className="activity-filter-label">Category</span>
        <div className="activity-filter-row">
          <SmoothSelect
            value={value.categoryId}
            onChange={(categoryId) => onChange({ ...value, categoryId })}
            aria-label="Filter by category"
            options={categoryOptions}
          />
        </div>
      </div>
    </div>
  )
}
