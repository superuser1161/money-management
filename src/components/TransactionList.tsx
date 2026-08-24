import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowLeftRight,
  ImageIcon,
  RefreshCw,
  SlidersHorizontal,
  Wallet,
} from 'lucide-react'
import { useMemo } from 'react'
import { CategoryIconView } from '@/lib/categoryIcons'
import { formatCategoryLabel } from '@/lib/categories'
import { formatMoney, todayISO } from '@/lib/format'
import { softSpring } from '@/lib/motion'
import type { BudgetAccount, Category, Transaction } from '@/types'

interface TransactionListProps {
  items: Transaction[]
  accounts: BudgetAccount[]
  categories: Category[]
  /** When set to an account id, transfer signs follow that account. 'all' = transfers net to 0. */
  activeAccountId?: string | 'all'
  showAccount?: boolean
  balancesHidden?: boolean
  variant?: 'default' | 'activity'
  selectedIds?: string[]
  onToggleSelect?: (id: string) => void
  onSelect: (tx: Transaction) => void
}

function maskMoney(hidden: boolean, amount: number, prefix: string, currency = 'MMK') {
  if (hidden) return '••••'
  return `${prefix}${formatMoney(amount, currency)}`
}

/** Cash impact for day nets. Transfers are internal when viewing all accounts. */
function signedDelta(tx: Transaction, activeAccountId: string | 'all') {
  if (tx.type === 'income') return tx.amount
  if (tx.type === 'expense') return -tx.amount
  if (tx.type === 'adjustment') {
    return tx.adjustmentDirection === 'decrease' ? -tx.amount : tx.amount
  }

  if (activeAccountId === 'all') return 0
  if (tx.transferAccountId === activeAccountId) return tx.amount
  if (tx.accountId === activeAccountId) return -tx.amount
  return 0
}

function transferAmountPrefix(
  tx: Transaction,
  activeAccountId: string | 'all',
): string {
  if (activeAccountId === 'all') return ''
  if (tx.transferAccountId === activeAccountId) return '+'
  return '−'
}

function formatDayLabel(dateISO: string) {
  const today = todayISO()
  const yesterdayDate = new Date(`${today}T00:00:00`)
  yesterdayDate.setDate(yesterdayDate.getDate() - 1)
  const y = yesterdayDate.getFullYear()
  const m = String(yesterdayDate.getMonth() + 1).padStart(2, '0')
  const d = String(yesterdayDate.getDate()).padStart(2, '0')
  const yesterday = `${y}-${m}-${d}`

  if (dateISO === today) return 'Today'
  if (dateISO === yesterday) return 'Yesterday'

  const date = new Date(`${dateISO}T00:00:00`)
  const sameYear = date.getFullYear() === new Date().getFullYear()
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  })
}

function formatActivityDayTitle(dateISO: string) {
  const date = new Date(`${dateISO}T00:00:00`)
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    year: 'numeric',
  })
}

export function TransactionList({
  items,
  accounts,
  categories,
  activeAccountId = 'all',
  showAccount = false,
  balancesHidden = false,
  variant = 'default',
  selectedIds,
  onToggleSelect,
  onSelect,
}: TransactionListProps) {
  const accountMap = Object.fromEntries(accounts.map((a) => [a.id, a]))
  const categoryMap = Object.fromEntries(categories.map((c) => [c.id, c]))
  const reduce = useReducedMotion()
  const isActivity = variant === 'activity'

  const groups = useMemo(() => {
    // Preserve source order within each day (newest-added first in the store).
    const map = new Map<string, Transaction[]>()
    for (const tx of items) {
      const list = map.get(tx.date)
      if (list) list.push(tx)
      else map.set(tx.date, [tx])
    }

    return [...map.entries()]
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([date, txs]) => ({
        date,
        txs,
        net: txs.reduce((sum, tx) => sum + signedDelta(tx, activeAccountId), 0),
      }))
  }, [items, activeAccountId])

  if (items.length === 0) {
    return (
      <motion.div
        className="empty-state tx-empty"
        initial={reduce ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={softSpring}
      >
        <span className="tx-empty-icon" aria-hidden>
          <ArrowLeftRight size={22} strokeWidth={1.75} />
        </span>
        <p>No transactions in this period.</p>
        <span>Add income or expenses to start tracking.</span>
      </motion.div>
    )
  }

  return (
    <div className={`tx-list ${isActivity ? 'is-activity' : ''}`}>
      {groups.map((group) => {
          const netPrefix = group.net > 0 ? '+' : group.net < 0 ? '−' : ''
          const netClass =
            group.net > 0 ? 'income' : group.net < 0 ? 'expense' : ''
          const dayNumber = group.date.slice(8, 10).replace(/^0/, '')

          return (
            <section key={group.date} className="tx-day">
              <header
                className={`tx-day-head ${isActivity ? 'is-activity' : ''}`}
              >
                {isActivity ? (
                  <>
                    <div className="tx-day-title">
                      <span className="tx-day-number" aria-hidden>
                        {dayNumber}
                      </span>
                      <time dateTime={group.date}>
                        {formatActivityDayTitle(group.date)}
                      </time>
                    </div>
                    <span className={`tx-day-net ${netClass}`}>
                      {balancesHidden
                        ? '••••'
                        : `${netPrefix}${formatMoney(Math.abs(group.net))}`}
                    </span>
                  </>
                ) : (
                  <>
                    <time dateTime={group.date}>{formatDayLabel(group.date)}</time>
                    <span className={`tx-day-net ${netClass}`}>
                      {balancesHidden
                        ? '••••'
                        : `${netPrefix}${formatMoney(Math.abs(group.net))}`}
                    </span>
                  </>
                )}
              </header>

              <ul className="tx-day-items">
                {group.txs.map((tx) => {
                  const account = accountMap[tx.accountId]
                  const toAccount = tx.transferAccountId
                    ? accountMap[tx.transferAccountId]
                    : null
                  const category = categoryMap[tx.categoryId]
                  const isTransfer = tx.type === 'transfer'
                  const isAdjustment = tx.type === 'adjustment'
                  const label = isTransfer
                    ? `${account?.name ?? 'From'} → ${toAccount?.name ?? 'To'}`
                    : isAdjustment
                      ? tx.payee || tx.note || 'Balance adjustment'
                      : formatCategoryLabel(categoryMap, tx.categoryId)
                  const showAccountRow =
                    isActivity ||
                    (showAccount && !isTransfer && !isAdjustment && account)
                  const amountTone = isAdjustment
                    ? tx.adjustmentDirection === 'decrease'
                      ? 'expense'
                      : 'income'
                    : tx.type
                  const amountPrefix = isTransfer
                    ? transferAmountPrefix(tx, activeAccountId)
                    : isAdjustment
                      ? tx.adjustmentDirection === 'decrease'
                        ? '−'
                        : '+'
                      : tx.type === 'expense'
                        ? '−'
                        : '+'

                  return (
                    <li
                      key={tx.id}
                      className={`tx-row-wrap ${selectedIds?.includes(tx.id) ? 'is-selected' : ''}`}
                    >
                      {onToggleSelect ? (
                        <label className="tx-select">
                          <input
                            type="checkbox"
                            checked={selectedIds?.includes(tx.id) ?? false}
                            onChange={() => onToggleSelect(tx.id)}
                            aria-label={`Select ${label}`}
                          />
                        </label>
                      ) : null}
                      <button
                        type="button"
                        className={`tx-row is-selectable ${tx.type} ${isActivity ? 'is-activity' : ''}`}
                        onClick={() => onSelect(tx)}
                        aria-label={`Edit ${label}`}
                      >
                        <span
                          className={`category-icon-badge ${isTransfer ? 'transfer' : isAdjustment ? 'adjustment' : tx.type}`}
                          aria-hidden
                        >
                          {isTransfer ? (
                            <ArrowLeftRight size={16} strokeWidth={2} />
                          ) : isAdjustment ? (
                            <SlidersHorizontal size={16} strokeWidth={2} />
                          ) : (
                            <CategoryIconView
                              name={category?.icon ?? 'circle'}
                              size={16}
                            />
                          )}
                        </span>

                        <div className="tx-main">
                          <div className="tx-top">
                            <span className="tx-category">{label}</span>
                            <span className={`tx-amount ${amountTone}`}>
                              {maskMoney(
                                balancesHidden,
                                tx.amount,
                                amountPrefix,
                              )}
                            </span>
                          </div>

                          <div className="tx-meta">
                            {showAccountRow && account && (
                              <span className="tx-account">
                                {isActivity ? (
                                  account.iconDataUrl ? (
                                    <img
                                      className="account-icon-img"
                                      src={account.iconDataUrl}
                                      alt=""
                                      aria-hidden
                                    />
                                  ) : (
                                    <Wallet size={12} strokeWidth={2} aria-hidden />
                                  )
                                ) : account.iconDataUrl ? (
                                  <img
                                    className="account-icon-img"
                                    src={account.iconDataUrl}
                                    alt=""
                                    aria-hidden
                                  />
                                ) : (
                                  <span
                                    className="filter-dot"
                                    style={{ background: account.color }}
                                    aria-hidden
                                  />
                                )}
                                {account.name}
                              </span>
                            )}
                            {(tx.payee || tx.note) && (
                              <span className="tx-note" title={tx.payee || tx.note}>
                                {tx.payee ? `${tx.payee}${tx.note ? ` · ${tx.note}` : ''}` : tx.note}
                              </span>
                            )}
                            {(tx.tags ?? []).slice(0, 3).map((tag) => (
                              <span key={tag} className="tx-tag is-user-tag">
                                #{tag}
                              </span>
                            ))}
                            {!isActivity && tx.recurringId && (
                              <span className="tx-tag">
                                <RefreshCw size={11} strokeWidth={2.25} aria-hidden />
                                Recurring
                              </span>
                            )}
                            {!isActivity && tx.receiptDataUrl && (
                              <span className="tx-tag">
                                <ImageIcon size={11} strokeWidth={2.25} aria-hidden />
                                Receipt
                              </span>
                            )}
                          </div>
                        </div>

                        {tx.receiptDataUrl && (
                          <img
                            className="tx-receipt-thumb"
                            src={tx.receiptDataUrl}
                            alt=""
                          />
                        )}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
    </div>
  )
}
