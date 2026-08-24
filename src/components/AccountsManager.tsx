import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowLeft,
  ImagePlus,
  Pencil,
  Plus,
  Settings2,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { formatMoney } from '@/lib/format'
import { listItem, softSpring, stagger } from '@/lib/motion'
import { compressImageFile } from '@/lib/image'
import { notifyConfirm, notifyError, notifySuccess } from '@/lib/notify'
import {
  ACCOUNT_COLORS,
  COMMON_CURRENCIES,
  type AccountKind,
  type BudgetAccount,
} from '@/types'
import { BottomSheet } from './BottomSheet'
import { SmoothSelect } from './ui/SmoothSelect'

interface AccountsManagerProps {
  accounts: BudgetAccount[]
  balances: Record<string, number>
  hidden?: boolean
  defaultCurrency?: string
  onAdd: (input: {
    name: string
    openingBalance?: number
    color?: string
    iconDataUrl?: string
    kind?: AccountKind
    currency?: string
    apr?: number
    includeInOverall?: boolean
  }) => void
  onUpdate: (
    id: string,
    patch: Partial<
      Pick<
        BudgetAccount,
        | 'name'
        | 'color'
        | 'openingBalance'
        | 'iconDataUrl'
        | 'kind'
        | 'currency'
        | 'apr'
        | 'includeInOverall'
      >
    >,
  ) => void
  onDelete: (id: string) => boolean
  onAdjust?: (accountId: string) => void
  onBack?: () => void
}

export function AccountsManager({
  accounts,
  balances,
  hidden = false,
  defaultCurrency = 'MMK',
  onAdd,
  onUpdate,
  onDelete,
  onAdjust,
  onBack,
}: AccountsManagerProps) {
  const [open, setOpen] = useState(false)
  const [editorOpen, setEditorOpen] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const nameInputRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [opening, setOpening] = useState('')
  const [color, setColor] = useState<string>(ACCOUNT_COLORS[0])
  const [iconDataUrl, setIconDataUrl] = useState('')
  const [kind, setKind] = useState<AccountKind>('cash')
  const [currency, setCurrency] = useState(defaultCurrency)
  const [apr, setApr] = useState('')
  const [includeInOverall, setIncludeInOverall] = useState(true)
  const [editingId, setEditingId] = useState<string | null>(null)
  const reduce = useReducedMotion()

  function resetForm() {
    setName('')
    setOpening('')
    setColor(ACCOUNT_COLORS[accounts.length % ACCOUNT_COLORS.length])
    setIconDataUrl('')
    setKind('cash')
    setCurrency(defaultCurrency)
    setApr('')
    setIncludeInOverall(true)
    setEditingId(null)
  }

  function closeEditor() {
    resetForm()
    setEditorOpen(false)
  }

  function closeManage() {
    closeEditor()
    setOpen(false)
  }

  function focusForm() {
    requestAnimationFrame(() => {
      nameInputRef.current?.focus({ preventScroll: true })
    })
  }

  function startCreate() {
    resetForm()
    setColor(ACCOUNT_COLORS[accounts.length % ACCOUNT_COLORS.length])
    setOpen(true)
    setEditorOpen(true)
    focusForm()
  }

  function startEdit(account: BudgetAccount) {
    setOpen(true)
    setEditorOpen(true)
    setEditingId(account.id)
    setName(account.name)
    setOpening(account.openingBalance ? String(account.openingBalance) : '')
    setColor(account.color)
    setIconDataUrl(account.iconDataUrl ?? '')
    setKind(account.kind || 'cash')
    setCurrency(account.currency || defaultCurrency)
    setApr(account.apr != null ? String(account.apr) : '')
    setIncludeInOverall(account.includeInOverall !== false)
    focusForm()
  }

  async function handleIcon(file: File | undefined) {
    if (!file) return
    try {
      const dataUrl = await compressImageFile(file)
      setIconDataUrl(dataUrl)
    } catch {
      notifyError('Could not attach account image', 'Try a smaller image.')
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    const openingBalance = Number(opening) || 0

    if (editingId) {
      onUpdate(editingId, {
        name: trimmed,
        openingBalance,
        color,
        iconDataUrl: iconDataUrl || undefined,
        kind,
        currency,
        apr: apr ? Number(apr) : undefined,
        includeInOverall,
      })
      notifySuccess('Account updated', trimmed)
    } else {
      onAdd({
        name: trimmed,
        openingBalance,
        color,
        iconDataUrl: iconDataUrl || undefined,
        kind,
        currency,
        apr: apr ? Number(apr) : undefined,
        includeInOverall,
      })
      notifySuccess('Account created', trimmed)
    }
    resetForm()
    setEditorOpen(false)
  }

  return (
    <motion.div
      className="accounts-screen"
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={softSpring}
    >
      <div className="categories-toolbar">
        <div className={`page-intro${onBack ? ' settings-detail-head' : ''}`}>
          {onBack ? (
            <button type="button" className="manage-btn" onClick={onBack}>
              <ArrowLeft size={14} strokeWidth={2.25} aria-hidden />
              Back
            </button>
          ) : null}
          <h2 className="page-title">Budget accounts</h2>
          <p className="page-subtitle">Opening balances and running totals.</p>
        </div>
        <div className="manage-toolbar-actions">
          {open && (
            <button
              type="button"
              className="manage-btn"
              onClick={startCreate}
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

      <section className="accounts-panel">
        <motion.ul
          className="accounts-list"
          variants={stagger}
          initial={reduce ? false : 'hidden'}
          animate="show"
        >
        <AnimatePresence mode="popLayout" initial={false}>
          {accounts.map((account) => {
            const balance = balances[account.id] ?? 0
            return (
              <motion.li
                key={account.id}
                className={`accounts-row ${open ? 'is-managing' : ''}`}
                variants={listItem}
                layout
                exit="exit"
              >
                {account.iconDataUrl ? (
                  <img
                    className="account-swatch-image"
                    src={account.iconDataUrl}
                    alt=""
                    aria-hidden
                  />
                ) : (
                  <span
                    className="account-swatch"
                    style={{ background: account.color }}
                    aria-hidden
                  />
                )}
                <div className="accounts-main">
                  <span className="account-name">{account.name}</span>
                  <span className="accounts-meta">
                    Opening{' '}
                    {hidden
                      ? '••••'
                      : formatMoney(account.openingBalance, account.currency)}
                    {' · '}
                    {account.kind || 'cash'} · {account.currency || 'MMK'}
                    {account.includeInOverall === false
                      ? ' · excluded from overall'
                      : ''}
                  </span>
                </div>
                <span
                  className={`account-balance ${balance >= 0 ? 'is-positive' : 'is-negative'}`}
                >
                  {hidden
                    ? '••••••'
                    : formatMoney(balance, account.currency)}
                </span>
                <AnimatePresence initial={false}>
                  {open && (
                    <motion.div
                      className="row-actions"
                      role="group"
                      aria-label="Account actions"
                      initial={reduce ? false : { opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                    >
                      <button
                        type="button"
                        className="tile-action tile-action--edit"
                        onClick={() => startEdit(account)}
                        aria-label={`Edit ${account.name}`}
                        title="Edit"
                      >
                        <Pencil size={15} strokeWidth={2.25} aria-hidden />
                      </button>
                      {onAdjust && (
                        <button
                          type="button"
                          className="tile-action tile-action--edit"
                          onClick={() => onAdjust(account.id)}
                          aria-label={`Adjust ${account.name} balance`}
                          title="Adjust balance"
                        >
                          <SlidersHorizontal size={15} strokeWidth={2.25} aria-hidden />
                        </button>
                      )}
                      <button
                        type="button"
                        className="tile-action tile-action--delete"
                        disabled={accounts.length <= 1}
                        onClick={() => {
                          if (accounts.length <= 1) {
                            notifyError(
                              'Cannot delete last account',
                              'Create another account first.',
                            )
                            return
                          }
                          notifyConfirm({
                            title: `Delete “${account.name}”?`,
                            description:
                              'Its transactions move to another account.',
                            confirmLabel: 'Delete',
                            danger: true,
                            onConfirm: () => {
                              onDelete(account.id)
                              if (editingId === account.id) closeEditor()
                              notifySuccess('Account deleted', account.name)
                            },
                          })
                        }}
                        aria-label={`Delete ${account.name}`}
                        title="Delete"
                      >
                        <Trash2 size={15} strokeWidth={2.25} aria-hidden />
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.li>
            )
          })}
        </AnimatePresence>
      </motion.ul>
      </section>

      <BottomSheet
        open={editorOpen}
        title={editingId ? 'Edit account' : 'New account'}
        onClose={closeEditor}
      >
        <form
          ref={formRef}
          className="manage-editor manage-editor--sheet"
          onSubmit={handleSubmit}
        >
          <p className="manage-editor-sub">
            {editingId
              ? 'Update name, opening balance, color, or image.'
              : 'Add a wallet, bank, or cash account.'}
          </p>

          <div className="form-grid manage-editor-fields">
            <label className="full">
              <span>Name</span>
              <input
                ref={nameInputRef}
                type="text"
                placeholder="e.g. KBZ Bank, Wallet, Savings"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={40}
                required
              />
            </label>

            <label className="full">
              <span>Opening balance</span>
              <input
                type="number"
                step="any"
                inputMode="decimal"
                placeholder="0"
                value={opening}
                onChange={(e) => setOpening(e.target.value)}
              />
            </label>

            <label>
              <span>Type</span>
              <SmoothSelect
                value={kind}
                onChange={(v) => setKind(v as AccountKind)}
                options={[
                  { value: 'cash', label: 'Cash / checking' },
                  { value: 'credit', label: 'Credit card' },
                  { value: 'loan', label: 'Loan' },
                  { value: 'asset', label: 'Asset / investment' },
                ]}
              />
            </label>

            <label>
              <span>Currency</span>
              <SmoothSelect
                value={currency}
                onChange={setCurrency}
                options={[...COMMON_CURRENCIES].map((c) => ({
                  value: c,
                  label: c,
                }))}
              />
            </label>

            {(kind === 'credit' || kind === 'loan') && (
              <label className="full">
                <span>APR %</span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  placeholder="e.g. 18"
                  value={apr}
                  onChange={(e) => setApr(e.target.value)}
                />
              </label>
            )}

            <label className="full feature-check">
              <input
                type="checkbox"
                checked={includeInOverall}
                onChange={(e) => setIncludeInOverall(e.target.checked)}
              />
              <span>Include in Overall balance</span>
            </label>

            <div className="full receipt-field account-icon-field">
              <span>Account image</span>
              {iconDataUrl ? (
                <div className="receipt-preview account-icon-preview">
                  <img src={iconDataUrl} alt="Account icon preview" />
                  <button
                    type="button"
                    className="icon-btn danger"
                    aria-label="Remove account image"
                    onClick={() => setIconDataUrl('')}
                  >
                    <X size={15} strokeWidth={2} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => fileRef.current?.click()}
                >
                  <ImagePlus size={16} strokeWidth={2} aria-hidden />
                  Attach picture
                </button>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  void handleIcon(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
            </div>

            <fieldset className="full color-field">
              <legend>Color</legend>
              <div className="color-options">
                {ACCOUNT_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`color-dot ${color === c ? 'active' : ''}`}
                    style={{ background: c }}
                    onClick={() => setColor(c)}
                    aria-label={`Color ${c}`}
                    aria-pressed={color === c}
                  />
                ))}
              </div>
            </fieldset>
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
              {editingId ? 'Save account' : 'Create account'}
            </button>
          </div>
        </form>
      </BottomSheet>
    </motion.div>
  )
}
