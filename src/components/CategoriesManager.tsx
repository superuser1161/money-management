import { AnimatePresence, motion, Reorder, useDragControls, useReducedMotion } from 'framer-motion'
import {
  ChevronDown,
  ChevronRight,
  CircleDollarSign,
  GripVertical,
  Pencil,
  Plus,
  Settings2,
  Trash2,
  Wand2,
  X,
} from 'lucide-react'
import {
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from 'react'
import {
  CategoryIconView,
  suggestCategoryIcon,
  type CategoryIcon,
} from '@/lib/categoryIcons'
import {
  childCategories,
  rollupCategoryAmount,
  topLevelCategories,
} from '@/lib/categories'
import { formatMoney, toMonthKey } from '@/lib/format'
import { buildEnvelopeSummary } from '@/lib/envelopes'
import { resolveBudgetAmount, rollupBudgetAmount } from '@/lib/insights'
import { listItem, softSpring, stagger } from '@/lib/motion'
import { notifyConfirm, notifyError, notifySuccess } from '@/lib/notify'
import {
  filterByTimeRange,
  type TimeRange,
} from '@/lib/timeRange'
import type {
  Category,
  CategoryBudget,
  EntryType,
  Transaction,
} from '@/types'
import { transactionCategoryAmounts } from '@/types'
import { ActivityPeriodBar } from './ActivityPeriodBar'
import { BottomSheet } from './BottomSheet'
import { IconPicker } from './IconPicker'
import { SmoothSelect } from './ui/SmoothSelect'

function EnvelopeBanner({
  categories,
  budgets,
  transactions,
  monthKey,
}: {
  categories: Category[]
  budgets: CategoryBudget[]
  transactions: Transaction[]
  monthKey: string
}) {
  const summary = useMemo(
    () =>
      buildEnvelopeSummary({
        categories,
        budgets,
        transactions,
        budgetPeriod: 'monthly',
        periodAnchor: 1,
        anchorDate: `${monthKey}-15`,
      }),
    [categories, budgets, transactions, monthKey],
  )

  return (
    <div className="envelope-banner" aria-label="Ready to assign">
      <div className="envelope-stat">
        <span className="envelope-label">Ready to assign</span>
        <strong
          className={
            summary.readyToAssign >= 0 ? 'is-positive' : 'is-negative'
          }
        >
          {formatMoney(summary.readyToAssign)}
        </strong>
      </div>
      <div className="envelope-stat">
        <span className="envelope-label">Assigned</span>
        <strong>{formatMoney(summary.assigned)}</strong>
      </div>
      <div className="envelope-stat">
        <span className="envelope-label">Income</span>
        <strong>{formatMoney(summary.income)}</strong>
      </div>
    </div>
  )
}

const TILE_COLORS = [
  '#a78bfa',
  '#f472b6',
  '#60a5fa',
  '#38bdf8',
  '#2dd4bf',
  '#a3e635',
  '#fb923c',
  '#fbbf24',
  '#f87171',
  '#c084fc',
  '#34d399',
  '#e879f9',
] as const

const NONE_PARENT = '__none__'

function tileColor(index: number) {
  return TILE_COLORS[index % TILE_COLORS.length]
}

interface CategoriesManagerProps {
  categories: Category[]
  transactions: Transaction[]
  budgets: CategoryBudget[]
  range: TimeRange
  onRangeChange: (range: TimeRange) => void
  onOpenRangePicker: () => void
  onSelectCategory: (category: Category) => void
  onSetBudget: (categoryId: string, amount: number, monthKey: string) => void
  onAdd: (input: {
    name: string
    type: EntryType
    icon?: CategoryIcon
    parentId?: string
  }) => Category | null
  onUpdate: (
    id: string,
    patch: Partial<Pick<Category, 'name' | 'icon' | 'parentId'>>,
  ) => void
  onDelete: (id: string) => boolean
  onReorder: (type: EntryType, orderedParentIds: string[]) => void
  onReorderSubcategories: (parentId: string, orderedChildIds: string[]) => void
}

function CategoryDragHandle({
  controls,
  label,
}: {
  controls: ReturnType<typeof useDragControls>
  label: string
}) {
  return (
    <button
      type="button"
      className="category-drag-handle"
      aria-label={label}
      title="Drag to reorder"
      onPointerDown={(e) => controls.start(e)}
    >
      <GripVertical size={16} strokeWidth={2} aria-hidden />
    </button>
  )
}

export function CategoriesManager({
  categories,
  transactions,
  budgets,
  range,
  onRangeChange,
  onOpenRangePicker,
  onSelectCategory,
  onSetBudget,
  onAdd,
  onUpdate,
  onDelete,
  onReorder,
  onReorderSubcategories,
}: CategoriesManagerProps) {
  const [open, setOpen] = useState(false)
  const [editorOpen, setEditorOpen] = useState(false)
  const [tab, setTab] = useState<EntryType>('expense')
  const [name, setName] = useState('')
  const [icon, setIcon] = useState<CategoryIcon>('circle')
  const [iconLocked, setIconLocked] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [parentId, setParentId] = useState(NONE_PARENT)
  const [budgetEditId, setBudgetEditId] = useState<string | null>(null)
  const [budgetAmount, setBudgetAmount] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const nameInputRef = useRef<HTMLInputElement>(null)
  const reduce = useReducedMotion()

  const budgetMonthKey = toMonthKey(range.anchorDate)

  const rangeTx = useMemo(
    () => filterByTimeRange(transactions, range),
    [transactions, range],
  )

  const income = useMemo(
    () =>
      rangeTx
        .filter((t) => t.type === 'income')
        .reduce((s, t) => s + t.amount, 0),
    [rangeTx],
  )
  const expense = useMemo(
    () =>
      rangeTx
        .filter((t) => t.type === 'expense')
        .reduce((s, t) => s + t.amount, 0),
    [rangeTx],
  )

  const editorTitle = editingId
    ? parentId !== NONE_PARENT
      ? 'Edit subcategory'
      : 'Edit category'
    : parentId !== NONE_PARENT
      ? 'New subcategory'
      : 'New category'

  const parents = useMemo(
    () => topLevelCategories(categories, tab),
    [categories, tab],
  )

  const parentIds = useMemo(() => parents.map((p) => p.id), [parents])

  const selectedParent = useMemo(
    () =>
      parentId !== NONE_PARENT
        ? categories.find((c) => c.id === parentId)
        : undefined,
    [categories, parentId],
  )

  const editingHasChildren = Boolean(
    editingId && childCategories(categories, editingId).length > 0,
  )

  const parentOptions = useMemo(
    () => [
      { value: NONE_PARENT, label: 'None (top-level)' },
      ...parents
        .filter((p) => p.id !== editingId)
        .map((p) => ({ value: p.id, label: p.name, icon: p.icon })),
    ],
    [parents, editingId],
  )

  const totalsByCategory = useMemo(() => {
    const map = new Map<string, number>()
    for (const tx of rangeTx) {
      if (tx.type !== tab) continue
      for (const part of transactionCategoryAmounts(tx)) {
        map.set(
          part.categoryId,
          (map.get(part.categoryId) ?? 0) + part.amount,
        )
      }
    }
    return map
  }, [rangeTx, tab])

  function resetForm() {
    setName('')
    setIcon('circle')
    setIconLocked(false)
    setEditingId(null)
    setParentId(NONE_PARENT)
  }

  function closeEditor() {
    resetForm()
    setEditorOpen(false)
  }

  function closeManage() {
    closeEditor()
    setBudgetEditId(null)
    setBudgetAmount('')
    setOpen(false)
  }

  function focusForm() {
    const tryFocus = (attempts = 0) => {
      if (nameInputRef.current) {
        nameInputRef.current.focus({ preventScroll: true })
        return
      }
      if (attempts < 12) {
        requestAnimationFrame(() => tryFocus(attempts + 1))
      }
    }
    requestAnimationFrame(() => tryFocus())
  }

  function startCreate(underParentId?: string) {
    const parent = underParentId
      ? categories.find((c) => c.id === underParentId)
      : undefined

    setName('')
    setIcon(suggestCategoryIcon(''))
    setIconLocked(false)
    setEditingId(null)
    setParentId(parent && !parent.parentId ? parent.id : NONE_PARENT)
    if (parent && !parent.parentId) {
      setTab(parent.type)
      setExpandedId(parent.id)
    }
    setOpen(true)
    setEditorOpen(true)
    focusForm()
  }

  function startEdit(category: Category) {
    setOpen(true)
    setEditorOpen(true)
    setTab(category.type)
    setEditingId(category.id)
    setName(category.name)
    setIcon(category.icon)
    setIconLocked(true)
    setParentId(category.parentId ?? NONE_PARENT)
    focusForm()
  }

  function handleNameChange(next: string) {
    setName(next)
    if (!iconLocked) setIcon(suggestCategoryIcon(next))
  }

  function handleIconPick(next: CategoryIcon) {
    setIcon(next)
    setIconLocked(true)
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return

    const resolvedParent =
      editingHasChildren || parentId === NONE_PARENT ? undefined : parentId

    if (editingId) {
      onUpdate(editingId, {
        name: trimmed,
        icon,
        parentId: resolvedParent,
      })
      notifySuccess(
        resolvedParent ? 'Subcategory updated' : 'Category updated',
        trimmed,
      )
    } else {
      const created = onAdd({
        name: trimmed,
        type: tab,
        icon,
        parentId: resolvedParent,
      })
      if (!created) {
        notifyError(
          resolvedParent
            ? 'Subcategory already exists'
            : 'Category already exists',
          trimmed,
        )
        return
      }
      notifySuccess(
        resolvedParent ? 'Subcategory created' : 'Category created',
        trimmed,
      )
      if (resolvedParent) {
        setExpandedId(resolvedParent)
        // Stay in manage mode so the new subcategory is visible immediately.
        setName('')
        setIcon(suggestCategoryIcon(''))
        setIconLocked(false)
        setEditingId(null)
        setParentId(resolvedParent)
        focusForm()
        return
      }
    }
    resetForm()
    setEditorOpen(false)
  }

  function saveBudget(categoryId: string) {
    const value = Number(budgetAmount)
    onSetBudget(
      categoryId,
      Number.isFinite(value) ? value : 0,
      budgetMonthKey,
    )
    setBudgetEditId(null)
    setBudgetAmount('')
    notifySuccess(value > 0 ? 'Budget saved' : 'Budget cleared')
  }

  function confirmDelete(category: Category, topLevelCount: number) {
    const isParent = !category.parentId
    const kids = isParent ? childCategories(categories, category.id) : []
    if (isParent && topLevelCount <= 1) {
      notifyError(
        'Cannot delete last category',
        `Keep at least one ${tab} category.`,
      )
      return
    }
    notifyConfirm({
      title: `Delete “${category.name}”?`,
      description: kids.length
        ? `Also deletes ${kids.length} subcategor${kids.length === 1 ? 'y' : 'ies'}. Transactions move to another ${tab} category.`
        : 'Transactions move to another category of the same type.',
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: () => {
        if (onDelete(category.id)) {
          if (editingId === category.id) closeEditor()
          if (expandedId === category.id) setExpandedId(null)
          notifySuccess(
            category.parentId ? 'Subcategory deleted' : 'Category deleted',
            category.name,
          )
        }
      },
    })
  }

  function renderTileActions(category: Category) {
    return (
      <span className="row-actions" role="group" aria-label="Category actions">
        {!category.parentId && (
          <button
            type="button"
            className="tile-action tile-action--add"
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              startCreate(category.id)
            }}
            aria-label={`Add subcategory under ${category.name}`}
            title="Add subcategory"
          >
            <Plus size={15} strokeWidth={2.25} aria-hidden />
          </button>
        )}
        <button
          type="button"
          className="tile-action tile-action--edit"
          onClick={() => startEdit(category)}
          aria-label={`Edit ${category.name}`}
          title="Edit"
        >
          <Pencil size={15} strokeWidth={2.25} aria-hidden />
        </button>
        <button
          type="button"
          className="tile-action tile-action--delete"
          disabled={!category.parentId && parents.length <= 1}
          onClick={() => confirmDelete(category, parents.length)}
          aria-label={`Delete ${category.name}`}
          title="Delete"
        >
          <Trash2 size={15} strokeWidth={2.25} aria-hidden />
        </button>
      </span>
    )
  }

  function renderBudgetControls(category: Category, total: number) {
    if (tab !== 'expense') return null
    const ownLimit = resolveBudgetAmount(budgets, category.id, budgetMonthKey)
    const displayLimit = category.parentId
      ? ownLimit
      : rollupBudgetAmount(budgets, categories, category.id, budgetMonthKey)
    return (
      <>
        <button
          type="button"
          className={`manage-btn budget-set-btn ${budgetEditId === category.id ? 'is-open' : ''}`}
          onClick={() => {
            if (budgetEditId === category.id) {
              setBudgetEditId(null)
              setBudgetAmount('')
              return
            }
            setBudgetEditId(category.id)
            setBudgetAmount(ownLimit ? String(ownLimit) : '')
          }}
        >
          {budgetEditId === category.id ? (
            <X size={14} strokeWidth={2.25} aria-hidden />
          ) : (
            <CircleDollarSign size={14} strokeWidth={2.25} aria-hidden />
          )}
          {budgetEditId === category.id
            ? 'Close'
            : ownLimit
              ? 'Edit budget'
              : 'Set budget'}
        </button>
        {budgetEditId === category.id && (
          <div className="budget-inline">
            <input
              type="number"
              min="0"
              step="any"
              placeholder="Monthly limit"
              value={budgetAmount}
              onChange={(e) => setBudgetAmount(e.target.value)}
            />
            <button
              type="button"
              className="manage-btn"
              onClick={() => saveBudget(category.id)}
            >
              Save
            </button>
          </div>
        )}
        {displayLimit ? (
          <span className="category-tile-budget-meta">
            <span>Budget {formatMoney(displayLimit)}</span>
            <span>Used {formatMoney(total)}</span>
          </span>
        ) : null}
      </>
    )
  }

  return (
    <motion.section
      className="categories-screen"
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={softSpring}
    >
      <div className="categories-toolbar">
        <div className="page-intro">
          <h2 className="page-title">Budget</h2>
          <p className="page-subtitle">
            Set category limits and tap a tile to add a transaction.
          </p>
        </div>
        <div className="manage-toolbar-actions">
          {open && (
            <button
              type="button"
              className="manage-btn"
              onClick={() => startCreate()}
            >
              <Plus size={14} strokeWidth={2.25} aria-hidden />
              Add
            </button>
          )}
          <button
            type="button"
            className={`manage-btn ${open ? 'is-open' : ''}`}
            aria-expanded={open}
            onClick={() => {
              if (open) {
                closeManage()
              } else {
                setOpen(true)
              }
            }}
          >
            {open ? (
              <X size={14} strokeWidth={2.25} aria-hidden />
            ) : (
              <Settings2 size={14} strokeWidth={2.25} aria-hidden />
            )}
            {open ? 'Done' : 'Manage'}
          </button>
        </div>
      </div>

      <ActivityPeriodBar
        range={range}
        onChange={onRangeChange}
        onOpenPicker={onOpenRangePicker}
      />

      <EnvelopeBanner
        categories={categories}
        budgets={budgets}
        transactions={rangeTx}
        monthKey={budgetMonthKey}
      />

      <div className="category-flow-toggle" role="tablist" aria-label="Entry type">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'expense'}
          className={`category-flow-card expense ${tab === 'expense' ? 'is-active' : ''}`}
          onClick={() => {
            setTab('expense')
            setExpandedId(null)
          }}
        >
          <span className="category-flow-label">Expenses</span>
          <span className="category-flow-amount expense">{formatMoney(expense)}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'income'}
          className={`category-flow-card income ${tab === 'income' ? 'is-active' : ''}`}
          onClick={() => {
            setTab('income')
            setExpandedId(null)
          }}
        >
          <span className="category-flow-label">Incomes</span>
          <span className="category-flow-amount income">{formatMoney(income)}</span>
        </button>
      </div>

      <p className="category-grid-hint">
        {open
          ? 'Drag the handle to reorder. Edit, delete, or tap Add for a new one.'
          : `Tap a ${tab} category to add an entry.`}
      </p>

      {open ? (
        <div className="category-manage-stack">
          <Reorder.Group
            axis="y"
            values={parentIds}
            onReorder={(ids) => onReorder(tab, ids)}
            className="category-reorder-list"
          >
            {parents.map((category, index) => (
              <ManageCategoryItem
                key={category.id}
                category={category}
                index={index}
                categories={categories}
                totalsByCategory={totalsByCategory}
                budgets={budgets}
                monthKey={budgetMonthKey}
                renderBudgetControls={renderBudgetControls}
                renderTileActions={renderTileActions}
                onReorderSubcategories={onReorderSubcategories}
                onAddSubcategory={() => startCreate(category.id)}
              />
            ))}
          </Reorder.Group>

          <button
            type="button"
            className="category-tile category-tile-add category-reorder-add"
            onClick={() => startCreate()}
          >
            <span className="category-tile-icon" aria-hidden>
              <Plus size={18} strokeWidth={2} />
            </span>
            <span className="category-tile-body">
              <span className="category-tile-name">Add</span>
              <span className="category-tile-total category-tile-muted">
                New category
              </span>
            </span>
          </button>
        </div>
      ) : (
      <motion.div
        className="category-grid"
        variants={stagger}
        initial={reduce ? false : 'hidden'}
        animate="show"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {parents.map((category, index) => {
            const color = tileColor(index)
            const children = childCategories(categories, category.id)
            const total = rollupCategoryAmount(
              totalsByCategory,
              categories,
              category.id,
            )
            const limit = rollupBudgetAmount(
              budgets,
              categories,
              category.id,
              budgetMonthKey,
            )
            const pct =
              limit && limit > 0 ? Math.min(100, (total / limit) * 100) : null
            const style = { '--tile-color': color } as CSSProperties
            const expanded = expandedId === category.id
            const hasChildren = children.length > 0

            return (
              <motion.div
                key={category.id}
                className={`category-group ${expanded ? 'is-expanded' : ''} ${limit ? 'has-budget' : ''}`}
                variants={listItem}
                layout
                exit="exit"
              >
                <div className="category-tile" style={style}>
                    <>
                      <button
                        type="button"
                        className="category-tile-hit"
                        onClick={() => onSelectCategory(category)}
                      >
                        <span className="category-tile-icon" aria-hidden>
                          <CategoryIconView name={category.icon} size={18} />
                        </span>
                        <span className="category-tile-body">
                          <span className="category-tile-name">
                            {category.name}
                          </span>
                          <span className="category-tile-total">
                            <span className="category-tile-spent">
                              {formatMoney(total)}
                            </span>
                            {limit ? (
                              <>
                                <span className="category-tile-sep" aria-hidden>
                                  {' / '}
                                </span>
                                <span className="category-tile-limit">
                                  {formatMoney(limit)}
                                </span>
                              </>
                            ) : null}
                          </span>
                          {pct !== null && (
                            <span
                              className={`budget-bar compact ${pct >= 100 ? 'is-over' : pct >= 80 ? 'is-near' : ''}`}
                              aria-hidden
                            >
                              <span style={{ width: `${pct}%` }} />
                            </span>
                          )}
                        </span>
                      </button>
                      {hasChildren && (
                        <button
                          type="button"
                          className="category-expand-btn"
                          aria-expanded={expanded}
                          aria-label={
                            expanded
                              ? `Hide ${category.name} subcategories`
                              : `Show ${category.name} subcategories`
                          }
                          onClick={() =>
                            setExpandedId(expanded ? null : category.id)
                          }
                        >
                          {expanded ? (
                            <ChevronDown size={16} strokeWidth={2} />
                          ) : (
                            <ChevronRight size={16} strokeWidth={2} />
                          )}
                        </button>
                      )}
                    </>
                </div>

                <AnimatePresence initial={false}>
                  {expanded && hasChildren && (
                    <motion.div
                      className="subcategory-list"
                      initial={reduce ? false : { opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={reduce ? undefined : { opacity: 0, height: 0 }}
                    >
                      <button
                        type="button"
                        className="subcategory-chip is-parent"
                        onClick={() => onSelectCategory(category)}
                      >
                        <CategoryIconView name={category.icon} size={14} />
                        <span>{category.name} (general)</span>
                        <span className="subcategory-chip-amount">
                          {formatMoney(totalsByCategory.get(category.id) ?? 0)}
                        </span>
                      </button>
                      {children.map((child) => {
                        const childTotal =
                          totalsByCategory.get(child.id) ?? 0
                        return (
                          <button
                            key={child.id}
                            type="button"
                            className="subcategory-chip"
                            onClick={() => onSelectCategory(child)}
                          >
                            <CategoryIconView name={child.icon} size={14} />
                            <span>{child.name}</span>
                            <span className="subcategory-chip-amount">
                              {formatMoney(childTotal)}
                            </span>
                          </button>
                        )
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )
          })}
        </AnimatePresence>

        <motion.button
          type="button"
          className="category-tile category-tile-add"
          variants={listItem}
          onClick={() => startCreate()}
        >
          <span className="category-tile-icon" aria-hidden>
            <Plus size={18} strokeWidth={2} />
          </span>
          <span className="category-tile-body">
            <span className="category-tile-name">Add</span>
            <span className="category-tile-total category-tile-muted">
              New category
            </span>
          </span>
        </motion.button>
      </motion.div>
      )}

      <BottomSheet open={editorOpen} title={editorTitle} onClose={closeEditor}>
        <form
          ref={formRef}
          className="manage-editor manage-editor--sheet"
          onSubmit={handleSubmit}
        >
          <p className="manage-editor-sub">
            {editingId
              ? 'Update the name, parent, or icon.'
              : parentId !== NONE_PARENT
                ? 'Nest this under a parent category.'
                : `Create a new ${tab} category.`}
          </p>

          {!editingId && selectedParent && (
            <p className="category-parent-banner">
              Under <strong>{selectedParent.name}</strong>
            </p>
          )}

          <div className="form-grid manage-editor-fields">
            <label className="full">
              <span>Name</span>
              <input
                ref={nameInputRef}
                type="text"
                placeholder={
                  selectedParent
                    ? `e.g. under ${selectedParent.name}`
                    : 'e.g. Coffee, Salary, Phone bill'
                }
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                maxLength={40}
                required
              />
            </label>

            {!editingHasChildren && (
              <label className="full">
                <span>Parent category</span>
                <SmoothSelect
                  key={`parent-${parentId}`}
                  value={parentId || NONE_PARENT}
                  onChange={setParentId}
                  aria-label="Parent category"
                  options={parentOptions}
                />
              </label>
            )}

            <div className="full manage-editor-icon">
              <div className="icon-picker-head">
                <span>Icon</span>
                <button
                  type="button"
                  className="manage-btn"
                  onClick={() => {
                    setIcon(suggestCategoryIcon(name))
                    setIconLocked(false)
                  }}
                >
                  <Wand2 size={14} strokeWidth={2.25} aria-hidden />
                  Auto from name
                </button>
              </div>
              <IconPicker value={icon} onChange={handleIconPick} />
            </div>
          </div>

          <div className="manage-editor-actions">
            <button
              type="button"
              className="secondary-btn"
              onClick={closeEditor}
            >
              Cancel
            </button>
            <button type="submit" className="primary-btn">
              <Plus size={16} strokeWidth={2} aria-hidden />
              {editingId
                ? parentId !== NONE_PARENT
                  ? 'Save subcategory'
                  : 'Save category'
                : parentId !== NONE_PARENT
                  ? 'Create subcategory'
                  : 'Create category'}
            </button>
          </div>
        </form>
      </BottomSheet>
    </motion.section>
  )
}

interface ManageCategoryItemProps {
  category: Category
  index: number
  categories: Category[]
  totalsByCategory: Map<string, number>
  budgets: CategoryBudget[]
  monthKey: string
  renderBudgetControls: (category: Category, total: number) => ReactNode
  renderTileActions: (category: Category) => ReactNode
  onReorderSubcategories: (parentId: string, orderedChildIds: string[]) => void
  onAddSubcategory: () => void
}

function ManageCategoryItem({
  category,
  index,
  categories,
  totalsByCategory,
  budgets,
  monthKey,
  renderBudgetControls,
  renderTileActions,
  onReorderSubcategories,
  onAddSubcategory,
}: ManageCategoryItemProps) {
  const controls = useDragControls()
  const children = childCategories(categories, category.id)
  const childIds = children.map((c) => c.id)
  const total = rollupCategoryAmount(
    totalsByCategory,
    categories,
    category.id,
  )
  const limit = rollupBudgetAmount(
    budgets,
    categories,
    category.id,
    monthKey,
  )
  const style = { '--tile-color': tileColor(index) } as CSSProperties

  return (
    <Reorder.Item
      value={category.id}
      dragListener={false}
      dragControls={controls}
      className="category-group category-reorder-item"
      whileDrag={{ zIndex: 8, scale: 1.01 }}
    >
      <div className="category-tile is-managing" style={style}>
        <CategoryDragHandle
          controls={controls}
          label={`Reorder ${category.name}`}
        />
        <span className="category-tile-icon" aria-hidden>
          <CategoryIconView name={category.icon} size={18} />
        </span>
        <span className="category-tile-body">
          <span className="category-tile-name">{category.name}</span>
          <span className="category-tile-total">
            <span className="category-tile-spent">{formatMoney(total)}</span>
            {limit ? (
              <>
                <span className="category-tile-sep" aria-hidden>
                  {' / '}
                </span>
                <span className="category-tile-limit">{formatMoney(limit)}</span>
              </>
            ) : null}
          </span>
          {renderBudgetControls(category, total)}
        </span>
        {renderTileActions(category)}
      </div>

      {children.length > 0 ? (
        <Reorder.Group
          axis="y"
          values={childIds}
          onReorder={(ids) => onReorderSubcategories(category.id, ids)}
          className="subcategory-list"
        >
          {children.map((child) => (
            <ManageSubcategoryItem
              key={child.id}
              category={child}
              totalsByCategory={totalsByCategory}
              budgets={budgets}
              monthKey={monthKey}
              renderBudgetControls={renderBudgetControls}
              renderTileActions={renderTileActions}
            />
          ))}
        </Reorder.Group>
      ) : null}

      <button
        type="button"
        className="subcategory-chip is-add category-add-sub-inline"
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          onAddSubcategory()
        }}
      >
        <Plus size={14} strokeWidth={2} />
        <span>Add subcategory</span>
      </button>
    </Reorder.Item>
  )
}

function ManageSubcategoryItem({
  category,
  totalsByCategory,
  budgets,
  monthKey,
  renderBudgetControls,
  renderTileActions,
}: {
  category: Category
  totalsByCategory: Map<string, number>
  budgets: CategoryBudget[]
  monthKey: string
  renderBudgetControls: (category: Category, total: number) => ReactNode
  renderTileActions: (category: Category) => ReactNode
}) {
  const controls = useDragControls()
  const childTotal = totalsByCategory.get(category.id) ?? 0
  const childLimit = resolveBudgetAmount(budgets, category.id, monthKey)

  return (
    <Reorder.Item
      value={category.id}
      dragListener={false}
      dragControls={controls}
      className="subcategory-row is-managing category-reorder-sub"
      whileDrag={{ zIndex: 9, scale: 1.01 }}
    >
      <CategoryDragHandle
        controls={controls}
        label={`Reorder ${category.name}`}
      />
      <span className="category-tile-icon" aria-hidden>
        <CategoryIconView name={category.icon} size={16} />
      </span>
      <span className="category-tile-body">
        <span className="category-tile-name">{category.name}</span>
        <span className="category-tile-total">
          <span className="category-tile-spent">{formatMoney(childTotal)}</span>
          {childLimit ? (
            <>
              <span className="category-tile-sep" aria-hidden>
                {' / '}
              </span>
              <span className="category-tile-limit">
                {formatMoney(childLimit)}
              </span>
            </>
          ) : null}
        </span>
        {renderBudgetControls(category, childTotal)}
      </span>
      {renderTileActions(category)}
    </Reorder.Item>
  )
}
