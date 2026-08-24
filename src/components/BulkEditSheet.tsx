import { useMemo, useState, type FormEvent } from 'react'
import { Pencil } from 'lucide-react'
import {
  categorySelectOptions,
} from '@/lib/categories'
import type { BudgetAccount, Category, Transaction } from '@/types'
import { BottomSheet } from './BottomSheet'
import { SmoothSelect } from './ui/SmoothSelect'

const KEEP = '__keep__'

interface BulkEditSheetProps {
  open: boolean
  selectedIds: string[]
  transactions: Transaction[]
  accounts: BudgetAccount[]
  categories: Category[]
  onClose: () => void
  onApply: (patch: Partial<Omit<Transaction, 'id'>>) => void
}

export function BulkEditSheet({
  open,
  selectedIds,
  transactions,
  accounts,
  categories,
  onClose,
  onApply,
}: BulkEditSheetProps) {
  const [accountId, setAccountId] = useState(KEEP)
  const [categoryId, setCategoryId] = useState(KEEP)
  const [tagsText, setTagsText] = useState('')
  const [clearTags, setClearTags] = useState(false)

  const selected = useMemo(
    () => transactions.filter((tx) => selectedIds.includes(tx.id)),
    [transactions, selectedIds],
  )

  const entrySelected = selected.filter(
    (tx) => tx.type === 'income' || tx.type === 'expense',
  )
  const entryTypes = new Set(entrySelected.map((tx) => tx.type))
  const categoryType =
    entryTypes.size === 1 ? ([...entryTypes][0] as 'income' | 'expense') : null

  const categoryOptions = useMemo(() => {
    if (!categoryType) return []
    return categorySelectOptions(categories, categoryType)
  }, [categories, categoryType])

  function reset() {
    setAccountId(KEEP)
    setCategoryId(KEEP)
    setTagsText('')
    setClearTags(false)
  }

  function handleClose() {
    reset()
    onClose()
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const patch: Partial<Omit<Transaction, 'id'>> = {}
    if (accountId !== KEEP) patch.accountId = accountId
    if (categoryId !== KEEP && categoryType) patch.categoryId = categoryId
    if (clearTags) {
      patch.tags = undefined
    } else if (tagsText.trim()) {
      const tags = tagsText
        .split(/[,#]+/)
        .map((t) => t.trim().replace(/^#/, ''))
        .filter(Boolean)
        .slice(0, 8)
      if (tags.length > 0) patch.tags = tags
    }
    if (Object.keys(patch).length === 0) {
      handleClose()
      return
    }
    onApply(patch)
    reset()
    onClose()
  }

  const canApply =
    accountId !== KEEP ||
    categoryId !== KEEP ||
    clearTags ||
    tagsText.trim().length > 0

  return (
    <BottomSheet open={open} title="Edit selected" onClose={handleClose}>
      <form className="manage-editor manage-editor--sheet" onSubmit={handleSubmit}>
        <p className="manage-editor-sub">
          Update {selectedIds.length} transaction
          {selectedIds.length === 1 ? '' : 's'}. Leave fields on “Keep” to skip
          them.
          {entrySelected.length > 0 && entrySelected.length < selected.length
            ? ' Category only applies to income/expense rows.'
            : ''}
        </p>
        <div className="form-grid manage-editor-fields">
          <label className="full">
            <span>Account</span>
            <SmoothSelect
              value={accountId}
              onChange={setAccountId}
              options={[
                { value: KEEP, label: '— Keep —' },
                ...accounts.map((a) => ({ value: a.id, label: a.name })),
              ]}
            />
          </label>
          <label className="full">
            <span>Category</span>
            {categoryType ? (
              <SmoothSelect
                key={categoryType}
                value={categoryId}
                onChange={setCategoryId}
                options={[
                  { value: KEEP, label: '— Keep —' },
                  ...categoryOptions,
                ]}
              />
            ) : (
              <p className="accounts-meta" style={{ margin: 0 }}>
                {entrySelected.length === 0
                  ? 'No income/expense rows in this selection.'
                  : 'Selection mixes income and expense — edit category separately.'}
              </p>
            )}
          </label>
          <label className="full">
            <span>Tags</span>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => {
                setTagsText(e.target.value)
                if (e.target.value.trim()) setClearTags(false)
              }}
              placeholder="comma-separated (replaces existing)"
              disabled={clearTags}
              maxLength={120}
            />
          </label>
          <label className="full feature-check">
            <input
              type="checkbox"
              checked={clearTags}
              onChange={(e) => {
                setClearTags(e.target.checked)
                if (e.target.checked) setTagsText('')
              }}
            />
            <span>Clear all tags</span>
          </label>
        </div>
        <div className="manage-editor-actions">
          <button type="button" className="secondary-btn" onClick={handleClose}>
            Cancel
          </button>
          <button type="submit" className="primary-btn" disabled={!canApply}>
            <Pencil size={16} strokeWidth={2} aria-hidden />
            Apply
          </button>
        </div>
      </form>
    </BottomSheet>
  )
}
