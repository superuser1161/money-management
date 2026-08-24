import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowLeftRight, List, Pencil, Plus, SlidersHorizontal, Trash2, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ActivityPeriodBar } from '@/components/ActivityPeriodBar'
import {
  ActivityFilters,
  defaultActivityFilters,
} from '@/components/ActivityFilters'
import { AccountFilterBar } from '@/components/AccountFilterBar'
import {
  AlertBanner,
  formatDueBillLabel,
} from '@/components/AlertBanner'
import { AccountsManager } from '@/components/AccountsManager'
import { AuthScreen } from '@/components/AuthScreen'
import { BottomNav } from '@/components/BottomNav'
import { DesktopNav } from '@/components/DesktopNav'
import { BottomSheet } from '@/components/BottomSheet'
import { BulkEditSheet } from '@/components/BulkEditSheet'
import { CategoriesManager } from '@/components/CategoriesManager'
import { CategoryChart } from '@/components/CategoryChart'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { ConfirmHost } from '@/components/ConfirmHost'
import { Logo } from '@/components/Logo'
import { MonthPicker } from '@/components/MonthPicker'
import { MoreScreen } from '@/components/MoreScreen'
import { PeriodBalanceCard } from '@/components/PeriodBalanceCard'
import { PinLockScreen } from '@/components/PinLockScreen'
import { PlanScreen } from '@/components/PlanScreen'
import { ReportsScreen } from '@/components/ReportsScreen'
import { Summary } from '@/components/Summary'
import { TransactionForm } from '@/components/TransactionForm'
import { TransactionList } from '@/components/TransactionList'
import { TimeIntervalSheet } from '@/components/TimeIntervalSheet'
import { TransferForm } from '@/components/TransferForm'
import { AdjustmentForm } from '@/components/AdjustmentForm'
import { OverallBalance } from '@/components/OverallBalance'
import { UpdatePrompt } from '@/components/UpdatePrompt'
import { Toaster } from '@/components/ui/sonner'
import { useAuth } from '@/hooks/useAuth'
import { useBudget } from '@/hooks/useBudget'
import { useCloudSync } from '@/hooks/useCloudSync'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useTheme } from '@/hooks/useTheme'
import { buildInsights } from '@/lib/insights'
import {
  softSpring,
  stagger,
  tabPageVariants,
  tabTransition,
} from '@/lib/motion'
import { parseLocationTab, writeLocationTab } from '@/lib/navUrl'
import { notifyConfirm, notifyError, notifyInfo, notifySuccess } from '@/lib/notify'
import { isPinUnlocked } from '@/lib/pin'
import { todayISO, toMonthKey } from '@/lib/format'
import { buildDueBills } from '@/lib/recurring'
import {
  computePeriodBalances,
  defaultTimeRange,
  filterByTimeRange,
  resolveRangeBounds,
  type TimeRange,
} from '@/lib/timeRange'
import type {
  AccountFilter,
  Category,
  Transaction,
  TransactionDraft,
} from '@/types'

function App() {
  const {
    accounts,
    categories,
    transactions,
    budgets,
    recurring,
    goals,
    fxRates,
    rules,
    scheduled,
    debtPlans,
    settings,
    balances,
    overallBalance,
    missingFx,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    bulkUpdateTransactions,
    bulkDeleteTransactions,
    addTransfer,
    addAdjustment,
    addAccount,
    updateAccount,
    deleteAccount,
    addCategory,
    updateCategory,
    deleteCategory,
    reorderCategories,
    reorderSubcategories,
    setBudget,
    addRecurring,
    updateRecurring,
    deleteRecurring,
    materializeRecurring,
    addGoal,
    updateGoal,
    contributeGoal,
    withdrawGoal,
    deleteGoal,
    addScheduled,
    updateScheduled,
    deleteScheduled,
    updateDebtPlan,
    setTheme,
    setPalette,
    setActiveAccountId,
    setMonthKey,
    setMobileTab,
    setBalancesHidden,
    markReviewed,
    patchSettings,
    replaceAllData,
  } = useBudget()

  const {
    configured: cloudConfigured,
    status: authStatus,
    session,
    user,
    error: authError,
    setError: setAuthError,
    passwordRecovery,
    clearPasswordRecovery,
    signIn,
    signUp,
    signOut,
    resetPassword,
    updatePassword,
    changePassword,
  } = useAuth()

  const cloudPayload = useMemo(
    () => ({
      accounts,
      categories,
      transactions,
      budgets,
      recurring,
      goals,
      settings,
      fxRates,
      rules,
      scheduled,
      debtPlans,
    }),
    [
      accounts,
      categories,
      transactions,
      budgets,
      recurring,
      goals,
      settings,
      fxRates,
      rules,
      scheduled,
      debtPlans,
    ],
  )

  const onRemoteBudget = useCallback(
    (payload: {
      accounts: typeof accounts
      categories: typeof categories
      transactions: typeof transactions
      budgets: typeof budgets
      recurring: typeof recurring
      goals: typeof goals
      settings: typeof settings
      fxRates?: typeof fxRates
      rules?: typeof rules
      scheduled?: typeof scheduled
      debtPlans?: typeof debtPlans
    }) => {
      replaceAllData({
        accounts: payload.accounts,
        categories: payload.categories,
        transactions: payload.transactions,
        budgets: payload.budgets,
        recurring: payload.recurring,
        goals: payload.goals,
        fxRates: payload.fxRates ?? [],
        rules: payload.rules ?? [],
        scheduled: payload.scheduled ?? [],
        debtPlans: payload.debtPlans ?? [],
        settings: payload.settings,
      })
    },
    [replaceAllData],
  )

  const {
    syncState,
    lastSyncedAt,
    syncError,
    conflict,
    pendingLocalChanges,
    pull,
    pushNow,
    resolveConflict,
  } = useCloudSync({
      userId: user?.id ?? null,
      enabled: cloudConfigured && Boolean(user),
      data: cloudPayload,
      onRemote: onRemoteBudget,
    })

  const [pinUnlocked, setPinUnlocked] = useState(() => isPinUnlocked())
  const [editingTransfer, setEditingTransfer] = useState<Transaction | null>(null)
  const [editingAdjustment, setEditingAdjustment] = useState<Transaction | null>(
    null,
  )

  const handleSignOut = useCallback(async () => {
    try {
      localStorage.removeItem('daniel-cloud-updated-at')
      await signOut()
      notifySuccess('Signed out')
    } catch {
      notifyError('Sign out failed')
    }
  }, [signOut])

  const { resolved } = useTheme(settings.theme, settings.palette, setTheme)
  const reduce = useReducedMotion()
  const isMobile = useMediaQuery('(max-width: 640px)')

  const [authOpen, setAuthOpen] = useState(false)
  const [editing, setEditing] = useState<Transaction | null>(null)
  const [draft, setDraft] = useState<TransactionDraft | null>(null)
  const [transferOpen, setTransferOpen] = useState(false)
  const [adjustmentOpen, setAdjustmentOpen] = useState(false)
  const [adjustmentAccountId, setAdjustmentAccountId] = useState<string | null>(
    null,
  )
  const [activityRange, setActivityRange] = useState<TimeRange>(() =>
    defaultTimeRange(),
  )
  const [budgetRange, setBudgetRange] = useState<TimeRange>(() =>
    defaultTimeRange(),
  )
  const [activityFilters, setActivityFilters] = useState(defaultActivityFilters)
  const [activityAccountId, setActivityAccountId] =
    useState<AccountFilter>('all')
  const [selectedTxIds, setSelectedTxIds] = useState<string[]>([])
  const [bulkEditOpen, setBulkEditOpen] = useState(false)
  const [timeIntervalOpen, setTimeIntervalOpen] = useState(false)
  const [budgetIntervalOpen, setBudgetIntervalOpen] = useState(false)
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false)
  const autoBackupRan = useRef(false)
  const mobileTabRef = useRef(settings.mobileTab)
  const exitConfirmOpenRef = useRef(false)
  const urlTabBootstrapped = useRef(false)

  const monthKey = settings.monthKey
  const mobileTab = settings.mobileTab
  const hidden = settings.balancesHidden

  mobileTabRef.current = mobileTab
  exitConfirmOpenRef.current = exitConfirmOpen

  // Deep links: `?tab=plan` / `#reports` on first load; keep URL in sync after.
  useEffect(() => {
    if (!urlTabBootstrapped.current) {
      urlTabBootstrapped.current = true
      const fromUrl = parseLocationTab()
      if (fromUrl && fromUrl !== mobileTab) {
        setMobileTab(fromUrl)
        return
      }
    }
    writeLocationTab(mobileTab)
  }, [mobileTab, setMobileTab])

  useEffect(() => {
    if (
      activityAccountId !== 'all' &&
      !accounts.some((a) => a.id === activityAccountId)
    ) {
      setActivityAccountId('all')
    }
  }, [accounts, activityAccountId])

  useEffect(() => {
    const result = materializeRecurring()
    if (result && typeof result === 'object' && 'dueForNotify' in result) {
      void import('@/lib/webNotify').then(({ showBillNotification, getNotifyPermission }) => {
        if (getNotifyPermission() !== 'granted') return
        for (const item of result.dueForNotify) {
          showBillNotification(
            item.payee || item.note || 'Bill due',
            `${item.date} · ${item.amount}`,
          )
        }
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [mobileTab])

  useEffect(() => {
    if (session) setAuthOpen(false)
  }, [session])

  const draftOpenRef = useRef(false)
  const editingOpenRef = useRef(false)
  const transferOpenRef = useRef(false)
  const adjustmentOpenRef = useRef(false)
  draftOpenRef.current = Boolean(draft) && !editing
  editingOpenRef.current = Boolean(editing)
  transferOpenRef.current = transferOpen
  adjustmentOpenRef.current = adjustmentOpen

  useEffect(() => {
    if (!window.history.state?.danielGuard) {
      window.history.pushState({ danielGuard: true }, '')
    }

    function onPopState() {
      window.history.pushState({ danielGuard: true }, '')

      if (exitConfirmOpenRef.current) return

      if (draftOpenRef.current) {
        setDraft(null)
        return
      }
      if (editingOpenRef.current) {
        setEditing(null)
        return
      }
      if (transferOpenRef.current) {
        setTransferOpen(false)
        setEditingTransfer(null)
        return
      }
      if (adjustmentOpenRef.current) {
        setAdjustmentOpen(false)
        setAdjustmentAccountId(null)
        setEditingAdjustment(null)
        return
      }
      const tab = mobileTabRef.current
      if (tab === 'add') {
        setEditing(null)
        setDraft(null)
        setMobileTab('budget')
        return
      }
      if (tab === 'transfer') {
        setMobileTab('more')
        return
      }
      if (tab === 'reports') {
        setMobileTab('plan')
        return
      }
      if (tab === 'accounts') {
        setMobileTab('more')
        return
      }
      if (tab !== 'home') {
        setMobileTab('home')
        return
      }

      setExitConfirmOpen(true)
    }

    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [setMobileTab])

  function handleConfirmExit() {
    setExitConfirmOpen(false)
    exitConfirmOpenRef.current = false
    window.history.go(-2)
  }

  function handleCancelExit() {
    setExitConfirmOpen(false)
  }

  useEffect(() => {
    if (!settings.dailyAutoBackup) return
    if (settings.lastAutoBackupDate === todayISO()) return
    if (autoBackupRan.current) return
    autoBackupRan.current = true

    void (async () => {
      const { runDailyAutoBackup } = await import('@/lib/autoBackup')
      const result = await runDailyAutoBackup({
        accounts,
        categories,
        transactions,
        budgets,
        recurring,
        goals,
        fxRates,
        rules,
        scheduled,
        debtPlans,
        settings,
      })
      if (!result.ok) return
      patchSettings({ lastAutoBackupDate: todayISO() })
      notifySuccess(
        result.mode === 'replace'
          ? 'Daily backup replaced'
          : 'Daily backup downloaded',
        result.fileName,
      )
    })()
  }, [
    settings,
    accounts,
    categories,
    transactions,
    budgets,
    recurring,
    goals,
    fxRates,
    rules,
    scheduled,
    debtPlans,
    patchSettings,
  ])

  const scopedTx = useMemo(() => {
    if (settings.activeAccountId === 'all') return transactions
    return transactions.filter((tx) => {
      if (tx.type === 'transfer') {
        return (
          tx.accountId === settings.activeAccountId ||
          tx.transferAccountId === settings.activeAccountId
        )
      }
      return tx.accountId === settings.activeAccountId
    })
  }, [transactions, settings.activeAccountId])

  const monthTx = useMemo(
    () => scopedTx.filter((tx) => toMonthKey(tx.date) === monthKey),
    [scopedTx, monthKey],
  )

  const income = monthTx
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + t.amount, 0)
  const expense = monthTx
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + t.amount, 0)
  const expenses = monthTx.filter((t) => t.type === 'expense')

  const today = todayISO()
  const todayTx = scopedTx.filter((t) => t.date === today)
  const todayIncome = todayTx
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + t.amount, 0)
  const todayExpense = todayTx
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + t.amount, 0)

  const insights = useMemo(
    () =>
      buildInsights({
        monthKey,
        monthTx,
        allTx: scopedTx,
        categories,
        budgets,
      }),
    [monthKey, monthTx, scopedTx, categories, budgets],
  )

  const budgetWarnings = insights.filter((i) => i.tone === 'warn' && i.id.startsWith('budget')).length

  const budgetAlertInsights = useMemo(
    () =>
      insights.filter((i) => i.tone === 'warn' && i.id.startsWith('budget')),
    [insights],
  )

  const dueBillAlerts = useMemo(() => {
    return buildDueBills(recurring, today).map(({ id, rule, overdue }) => ({
      id,
      label: formatDueBillLabel(rule, categories),
      amount: rule.amount,
      nextDate: rule.nextDate,
      overdue,
      dueToday: rule.nextDate === today,
    }))
  }, [recurring, categories, today])

  useEffect(() => {
    if (budgetAlertInsights.length === 0 && dueBillAlerts.length === 0) return
    if (settings.lastAlertToastDate === today) return
    const parts: string[] = []
    if (budgetAlertInsights.length > 0) {
      parts.push(
        `${budgetAlertInsights.length} budget warning${budgetAlertInsights.length === 1 ? '' : 's'}`,
      )
    }
    if (dueBillAlerts.length > 0) {
      parts.push(
        `${dueBillAlerts.length} bill${dueBillAlerts.length === 1 ? '' : 's'} coming up`,
      )
    }
    notifyInfo('Attention needed', parts.join(' · '))
    patchSettings({ lastAlertToastDate: today })
    // Only toast once per calendar day
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [budgetAlertInsights.length, dueBillAlerts.length, today])

  const activityBounds = useMemo(
    () => resolveRangeBounds(activityRange),
    [
      activityRange.preset,
      activityRange.anchorDate,
      activityRange.customDay,
      activityRange.from,
      activityRange.to,
    ],
  )

  const activityScopedTx = useMemo(() => {
    if (activityAccountId === 'all') return transactions
    return transactions.filter((tx) => {
      if (tx.type === 'transfer') {
        return (
          tx.accountId === activityAccountId ||
          tx.transferAccountId === activityAccountId
        )
      }
      return tx.accountId === activityAccountId
    })
  }, [transactions, activityAccountId])

  const activityTx = useMemo(
    () => filterByTimeRange(activityScopedTx, activityRange),
    [activityScopedTx, activityRange],
  )

  const filteredActivityTx = useMemo(() => {
    const q = activityFilters.query.trim().toLowerCase()
    return activityTx.filter((tx) => {
      if (activityFilters.type !== 'all' && tx.type !== activityFilters.type) {
        return false
      }
      if (
        activityFilters.categoryId !== 'all' &&
        tx.categoryId !== activityFilters.categoryId
      ) {
        return false
      }
      if (!q) return true
      const tags = (tx.tags ?? []).join(' ').toLowerCase()
      const hay =
        `${tx.note} ${tx.payee ?? ''} ${tx.amount} ${tags}`.toLowerCase()
      return hay.includes(q)
    })
  }, [activityTx, activityFilters])

  const periodBalances = useMemo(
    () =>
      computePeriodBalances(
        accounts,
        transactions,
        activityAccountId,
        activityRange,
      ),
    [
      accounts,
      transactions,
      activityAccountId,
      activityBounds.from,
      activityBounds.to,
      activityRange,
    ],
  )

  const activeAccount =
    settings.activeAccountId === 'all'
      ? null
      : accounts.find((a) => a.id === settings.activeAccountId) ?? null

  const scopeLabel = activeAccount?.name ?? 'All accounts'
  const defaultAccountId =
    (settings.lastAccountId &&
      accounts.some((a) => a.id === settings.lastAccountId) &&
      settings.lastAccountId) ||
    activeAccount?.id ||
    accounts[0]?.id ||
    ''

  function clearFormState() {
    setEditing(null)
    setDraft(null)
  }

  function handleSelectCategory(category: Category) {
    setEditing(null)
    setDraft({ type: category.type, categoryId: category.id })
    if (!isMobile) setMobileTab('add')
  }

  function handleSubmit(data: Omit<Transaction, 'id'>) {
    if (editing) {
      updateTransaction(editing.id, data)
      clearFormState()
      notifySuccess('Transaction updated')
    } else {
      addTransaction(data)
      clearFormState()
      notifySuccess('Transaction added')
      if (!isMobile) setMobileTab('activity')
    }
  }

  function handleEdit(tx: Transaction) {
    if (tx.type === 'transfer') {
      setEditing(null)
      setDraft(null)
      setEditingAdjustment(null)
      setAdjustmentOpen(false)
      setEditingTransfer(tx)
      setTransferOpen(true)
      return
    }
    if (tx.type === 'adjustment') {
      setEditing(null)
      setDraft(null)
      setEditingTransfer(null)
      setTransferOpen(false)
      setEditingAdjustment(tx)
      setAdjustmentAccountId(tx.accountId)
      setAdjustmentOpen(true)
      return
    }
    setDraft(null)
    setEditingTransfer(null)
    setEditingAdjustment(null)
    setTransferOpen(false)
    setAdjustmentOpen(false)
    setEditing(tx)
  }

  function handleDelete(
    id: string,
    kind: 'transaction' | 'transfer' | 'adjustment' = 'transaction',
  ) {
    const copy = {
      transaction: {
        title: 'Delete this transaction?',
        success: 'Transaction deleted',
      },
      transfer: {
        title: 'Delete this transfer?',
        success: 'Transfer deleted',
      },
      adjustment: {
        title: 'Delete this adjustment?',
        success: 'Adjustment deleted',
      },
    }[kind]

    notifyConfirm({
      title: copy.title,
      description: 'You can add it again later if needed.',
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: () => {
        deleteTransaction(id)
        if (editing?.id === id) setEditing(null)
        if (editingTransfer?.id === id) {
          setEditingTransfer(null)
          setTransferOpen(false)
        }
        if (editingAdjustment?.id === id) {
          setEditingAdjustment(null)
          setAdjustmentOpen(false)
          setAdjustmentAccountId(null)
        }
        notifySuccess(copy.success)
      },
    })
  }

  function openTransfer() {
    if (accounts.length < 2) {
      notifyError(
        'Need another account',
        'Add a second budget account before transferring.',
      )
      return
    }
    setEditingTransfer(null)
    setAdjustmentOpen(false)
    setAdjustmentAccountId(null)
    setEditingAdjustment(null)
    setTransferOpen(true)
  }

  function openAdjustment(accountId?: string) {
    setTransferOpen(false)
    setEditingTransfer(null)
    setEditingAdjustment(null)
    setAdjustmentAccountId(accountId ?? null)
    setAdjustmentOpen(true)
  }

  function handleNavChange(tab: typeof mobileTab) {
    if (tab !== 'add' && tab !== 'transfer') clearFormState()
    if (tab !== 'activity') {
      setSelectedTxIds([])
      setBulkEditOpen(false)
    }
    setTransferOpen(false)
    setAdjustmentOpen(false)
    setAdjustmentAccountId(null)
    setEditingTransfer(null)
    setEditingAdjustment(null)
    setMobileTab(tab)
  }

  const filterBar = (
    <AccountFilterBar
      accounts={accounts}
      activeId={settings.activeAccountId}
      onChange={setActiveAccountId}
    />
  )

  const activityFilterBar = (
    <AccountFilterBar
      accounts={accounts}
      activeId={activityAccountId}
      onChange={setActivityAccountId}
    />
  )

  const monthSummary = (
    <div className="hero-block">
      <MonthPicker monthKey={monthKey} onChange={setMonthKey} />
      <Summary
        income={income}
        expense={expense}
        scopeLabel={scopeLabel}
        hidden={hidden}
      />
    </div>
  )

  const form = accounts.length > 0 && categories.length > 0 && (
    <div className="add-form-wrap">
      <TransactionForm
        key={
          draft
            ? `draft-${draft.categoryId}`
            : `new-${defaultAccountId}-${mobileTab}`
        }
        accounts={accounts}
        categories={categories}
        rules={rules}
        defaultAccountId={defaultAccountId}
        preferredExpenseCategoryId={settings.lastExpenseCategoryId}
        preferredIncomeCategoryId={settings.lastIncomeCategoryId}
        onSubmit={handleSubmit}
        draft={isMobile ? null : draft}
        onCancelDraft={() => {
          setDraft(null)
          if (!isMobile) setMobileTab('budget')
        }}
      />
    </div>
  )

  const quickAddSheet =
    isMobile &&
    draft &&
    !editing &&
    accounts.length > 0 &&
    categories.length > 0 && (
      <BottomSheet
        open
        title={
          draft.type === 'expense' ? 'Add expense' : 'Add income'
        }
        onClose={() => setDraft(null)}
      >
        <TransactionForm
          key={`sheet-${draft.categoryId}`}
          accounts={accounts}
          categories={categories}
          rules={rules}
          defaultAccountId={defaultAccountId}
          preferredExpenseCategoryId={settings.lastExpenseCategoryId}
          preferredIncomeCategoryId={settings.lastIncomeCategoryId}
          onSubmit={handleSubmit}
          draft={draft}
          onCancelDraft={() => setDraft(null)}
          variant="sheet"
        />
      </BottomSheet>
    )

  const editSheet =
    editing &&
    accounts.length > 0 &&
    categories.length > 0 && (
      <BottomSheet
        open
        title={editing.type === 'expense' ? 'Edit expense' : 'Edit income'}
        onClose={() => setEditing(null)}
      >
        <TransactionForm
          key={`edit-${editing.id}`}
          accounts={accounts}
          categories={categories}
          rules={rules}
          defaultAccountId={defaultAccountId}
          preferredExpenseCategoryId={settings.lastExpenseCategoryId}
          preferredIncomeCategoryId={settings.lastIncomeCategoryId}
          onSubmit={handleSubmit}
          editing={editing}
          onCancelEdit={() => setEditing(null)}
          onDelete={() => handleDelete(editing.id)}
          variant="sheet"
        />
      </BottomSheet>
    )

  const categoriesPanel = (
    <CategoriesManager
      categories={categories}
      transactions={transactions}
      budgets={budgets}
      range={budgetRange}
      onRangeChange={setBudgetRange}
      onOpenRangePicker={() => setBudgetIntervalOpen(true)}
      onSelectCategory={handleSelectCategory}
      onSetBudget={(categoryId, amount, budgetMonthKey) =>
        setBudget(categoryId, amount, budgetMonthKey)
      }
      onAdd={addCategory}
      onUpdate={updateCategory}
      onDelete={deleteCategory}
      onReorder={reorderCategories}
      onReorderSubcategories={reorderSubcategories}
    />
  )

  const morePanel = (
    <MoreScreen
      accounts={accounts}
      categories={categories}
      transactions={transactions}
      budgets={budgets}
      recurring={recurring}
      goals={goals}
      fxRates={fxRates}
      rules={rules}
      scheduled={scheduled}
      debtPlans={debtPlans}
      settings={settings}
      onOpenAccounts={() => setMobileTab('accounts')}
      onTransfer={openTransfer}
      onAdjust={openAdjustment}
      onSetTheme={setTheme}
      onSetPalette={setPalette}
      onToggleHidden={setBalancesHidden}
      onPatchSettings={patchSettings}
      onReplace={replaceAllData}
      onEditTransaction={(id) => {
        const tx = transactions.find((t) => t.id === id)
        if (tx && (tx.type === 'income' || tx.type === 'expense')) {
          setEditing(tx)
        }
      }}
      sync={
        cloudConfigured
          ? user
            ? {
                mode: 'signed-in' as const,
                email: user.email,
                syncState,
                lastSyncedAt,
                syncError,
                pendingLocalChanges,
                hasConflict: Boolean(conflict),
                conflictRemoteAt: conflict?.remoteUpdatedAt ?? null,
                onSyncNow: () => {
                  void (async () => {
                    const result = await pull()
                    if (result === 'ok') await pushNow()
                    if (
                      result === 'ok' ||
                      result === 'seeded' ||
                      result === 'applied'
                    ) {
                      notifySuccess('Synced')
                    } else if (result === 'conflict') {
                      notifyError(
                        'Sync conflict',
                        'Choose which version to keep.',
                      )
                    } else if (result === 'error') {
                      notifyError('Sync failed')
                    }
                  })()
                },
                onSignOut: () => {
                  void handleSignOut()
                },
                onChangePassword: async (currentPassword, newPassword) => {
                  try {
                    await changePassword(currentPassword, newPassword)
                  } catch (err) {
                    const message =
                      err instanceof Error
                        ? err.message
                        : 'Could not change password'
                    notifyError(message)
                    throw err
                  }
                },
              }
            : {
                mode: 'guest' as const,
                onSignIn: () => setAuthOpen(true),
              }
          : undefined
      }
    />
  )

  const transferSheet = transferOpen && accounts.length > 1 && (
    <BottomSheet
      open
      title={editingTransfer ? 'Edit transfer' : 'Transfer'}
      onClose={() => {
        setTransferOpen(false)
        setEditingTransfer(null)
      }}
    >
      <TransferForm
        key={`transfer-${editingTransfer?.id ?? defaultAccountId}`}
        accounts={accounts}
        defaultFromId={defaultAccountId}
        fxRates={fxRates}
        editing={editingTransfer}
        onCancel={() => {
          setTransferOpen(false)
          setEditingTransfer(null)
        }}
        onSubmit={(input) => {
          if (editingTransfer) {
            updateTransaction(editingTransfer.id, {
              accountId: input.fromAccountId,
              transferAccountId: input.toAccountId,
              amount: input.amount,
              transferAmountTo: input.transferAmountTo,
              note: input.note,
              date: input.date,
              type: 'transfer',
              categoryId: '',
            })
            notifySuccess('Transfer updated')
          } else {
            const created = addTransfer(input)
            if (!created) {
              notifyError(
                'Transfer failed',
                'Check accounts and amounts for cross-currency transfers.',
              )
              return
            }
            notifySuccess('Transfer recorded')
          }
          setTransferOpen(false)
          setEditingTransfer(null)
          setMobileTab('activity')
        }}
        onDelete={
          editingTransfer
            ? () => handleDelete(editingTransfer.id, 'transfer')
            : undefined
        }
      />
    </BottomSheet>
  )

  const adjustmentSheet = adjustmentOpen && accounts.length > 0 && (
    <BottomSheet
      open
      title={editingAdjustment ? 'Edit adjustment' : 'Balance adjustment'}
      onClose={() => {
        setAdjustmentOpen(false)
        setAdjustmentAccountId(null)
        setEditingAdjustment(null)
      }}
    >
      <AdjustmentForm
        key={`adjustment-${editingAdjustment?.id ?? adjustmentAccountId ?? defaultAccountId}`}
        accounts={accounts}
        defaultAccountId={
          editingAdjustment?.accountId ??
          adjustmentAccountId ??
          defaultAccountId
        }
        editing={editingAdjustment}
        onCancel={() => {
          setAdjustmentOpen(false)
          setAdjustmentAccountId(null)
          setEditingAdjustment(null)
        }}
        onSubmit={(input) => {
          if (editingAdjustment) {
            updateTransaction(editingAdjustment.id, {
              accountId: input.accountId,
              adjustmentDirection: input.direction,
              amount: input.amount,
              note: input.note,
              date: input.date,
              type: 'adjustment',
              categoryId: '',
            })
            notifySuccess('Adjustment updated')
          } else {
            const created = addAdjustment(input)
            if (!created) return
            notifySuccess('Adjustment saved')
          }
          setAdjustmentOpen(false)
          setAdjustmentAccountId(null)
          setEditingAdjustment(null)
          setMobileTab('activity')
        }}
        onDelete={
          editingAdjustment
            ? () => handleDelete(editingAdjustment.id, 'adjustment')
            : undefined
        }
      />
    </BottomSheet>
  )

  const txSection = (
    <section className="list-section">
      <div className="list-head">
        <h2 className="section-title-with-icon">
          <List size={18} strokeWidth={2} aria-hidden />
          Transactions
          {filteredActivityTx.length > 0 && (
            <span className="tx-count">{filteredActivityTx.length}</span>
          )}
        </h2>
      </div>
      <PeriodBalanceCard
        key={`${periodBalances.from}_${periodBalances.to}_${activityAccountId}_${periodBalances.opening}_${periodBalances.closing}`}
        opening={periodBalances.opening}
        closing={periodBalances.closing}
        net={periodBalances.net}
        from={periodBalances.from}
        to={periodBalances.to}
        hidden={hidden}
      />
      <TransactionList
        items={filteredActivityTx}
        accounts={accounts}
        categories={categories}
        activeAccountId={activityAccountId}
        showAccount={activityAccountId === 'all'}
        balancesHidden={hidden}
        variant="activity"
        selectedIds={selectedTxIds}
        onToggleSelect={(id) =>
          setSelectedTxIds((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
          )
        }
        onSelect={handleEdit}
      />
    </section>
  )

  const bulkActionBar =
    mobileTab === 'activity' && selectedTxIds.length > 0 ? (
      <motion.div
        key="bulk-float"
        className="bulk-float"
        role="toolbar"
        aria-label="Bulk actions"
        initial={reduce ? false : { opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reduce ? undefined : { opacity: 0, y: 16 }}
        transition={softSpring}
      >
        <span className="bulk-float-count">
          {selectedTxIds.length} selected
        </span>
        <div className="bulk-float-actions">
          <button
            type="button"
            className="bulk-float-btn"
            onClick={() => setBulkEditOpen(true)}
            aria-label="Edit selected"
          >
            <Pencil size={16} strokeWidth={2.25} aria-hidden />
            <span>Edit</span>
          </button>
          <button
            type="button"
            className="bulk-float-btn is-danger"
            onClick={() => {
              notifyConfirm({
                title: `Delete ${selectedTxIds.length} transactions?`,
                confirmLabel: 'Delete',
                danger: true,
                onConfirm: () => {
                  bulkDeleteTransactions(selectedTxIds)
                  setSelectedTxIds([])
                  notifySuccess('Deleted')
                },
              })
            }}
            aria-label="Delete selected"
          >
            <Trash2 size={16} strokeWidth={2.25} aria-hidden />
            <span>Delete</span>
          </button>
          <button
            type="button"
            className="bulk-float-btn is-ghost"
            onClick={() => setSelectedTxIds([])}
            aria-label="Clear selection"
          >
            <X size={16} strokeWidth={2.25} aria-hidden />
          </button>
        </div>
      </motion.div>
    ) : null

  if (cloudConfigured && authStatus === 'loading') {
    return (
      <div className="app-shell auth-shell">
        <div className="atmosphere" aria-hidden />
        <div className="auth-card auth-loading">
          <div className="brand auth-brand">
            <Logo />
          </div>
          <p className="page-subtitle">Loading…</p>
        </div>
        <Toaster theme={resolved} />
      </div>
    )
  }

  if (cloudConfigured && passwordRecovery) {
    return (
      <>
        <AuthScreen
          recovery
          onSignIn={signIn}
          onSignUp={signUp}
          onUpdatePassword={updatePassword}
          error={authError}
          onClearError={() => setAuthError(null)}
          onCancelRecovery={() => {
            clearPasswordRecovery()
            void signOut()
          }}
        />
        <Toaster theme={resolved} />
      </>
    )
  }

  if (cloudConfigured && authOpen && !session) {
    return (
      <>
        <AuthScreen
          onSignIn={signIn}
          onSignUp={signUp}
          onResetPassword={resetPassword}
          error={authError}
          onClearError={() => setAuthError(null)}
          onContinueLocal={() => setAuthOpen(false)}
        />
        <Toaster theme={resolved} />
      </>
    )
  }

  if (settings.pinEnabled && !pinUnlocked) {
    return (
      <>
        <PinLockScreen
          pinHash={settings.pinHash}
          pinSalt={settings.pinSalt}
          onUnlocked={() => setPinUnlocked(true)}
        />
        <Toaster theme={resolved} />
      </>
    )
  }

  return (
    <div
      className={`app-shell ${isMobile ? 'has-bottom-nav' : 'app-shell--desktop'}`}
    >
      <div className="atmosphere" aria-hidden />

      <motion.header
        className="topbar"
        initial={reduce ? false : { opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={softSpring}
      >
        <div className="brand">
          <Logo />
        </div>
        {!isMobile && (
          <DesktopNav active={mobileTab} onChange={handleNavChange} />
        )}
      </motion.header>

      <motion.main
        className="layout"
        variants={stagger}
        initial={reduce ? false : 'hidden'}
        animate="show"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={mobileTab}
            className="tab-view"
            variants={tabPageVariants}
            initial={reduce ? false : 'enter'}
            animate="center"
            exit={reduce ? undefined : 'exit'}
            transition={reduce ? { duration: 0 } : tabTransition}
          >
            {mobileTab === 'home' && (
              <>
                <div className="home-grid">
                  <div className="home-primary">
                    <OverallBalance
                      total={overallBalance}
                      accounts={accounts.filter(
                        (a) => a.includeInOverall !== false,
                      )}
                      balances={balances}
                      hidden={hidden}
                      currency={settings.baseCurrency}
                      missingFx={missingFx}
                      onToggleHidden={() => setBalancesHidden(!hidden)}
                    />
                    <AlertBanner
                      budgetInsights={budgetAlertInsights}
                      dueBills={dueBillAlerts}
                      compact
                      onOpenPlan={() => setMobileTab('plan')}
                    />
                    {filterBar}
                    {monthSummary}
                    <button
                      type="button"
                      className="primary-btn home-add-cta"
                      onClick={() => setMobileTab('budget')}
                    >
                      <Plus size={16} strokeWidth={2.25} aria-hidden />
                      Add transaction
                    </button>
                  </div>
                  <div className="home-chart">
                    <CategoryChart expenses={expenses} categories={categories} />
                  </div>
                </div>
              </>
            )}

            {mobileTab === 'accounts' && (
              <>
                <AccountsManager
                  accounts={accounts}
                  balances={balances}
                  hidden={hidden}
                  defaultCurrency={settings.baseCurrency}
                  onAdd={addAccount}
                  onUpdate={updateAccount}
                  onDelete={deleteAccount}
                  onAdjust={(accountId) => openAdjustment(accountId)}
                  onBack={() => setMobileTab('more')}
                />
                <div className="account-quick-actions">
                  <button
                    type="button"
                    className="secondary-btn full-btn"
                    onClick={() => openAdjustment()}
                  >
                    <SlidersHorizontal size={16} strokeWidth={2} aria-hidden />
                    Adjust balance
                  </button>
                  {accounts.length > 1 && (
                    <button
                      type="button"
                      className="secondary-btn full-btn"
                      onClick={openTransfer}
                    >
                      <ArrowLeftRight size={16} strokeWidth={2} aria-hidden />
                      Transfer between accounts
                    </button>
                  )}
                </div>
              </>
            )}

            {(mobileTab === 'budget' || mobileTab === 'categories') &&
              categoriesPanel}
            {mobileTab === 'add' && form}
            {mobileTab === 'more' && morePanel}

            {mobileTab === 'plan' && (
              <PlanScreen
                goals={goals}
                accounts={accounts}
                categories={categories}
                recurring={recurring}
                scheduled={scheduled}
                debtPlans={debtPlans}
                balances={balances}
                transactions={scopedTx}
                monthKey={monthKey}
                defaultAccountId={defaultAccountId}
                baseCurrency={settings.baseCurrency}
                dismissedSubscriptionKeys={settings.dismissedSubscriptionKeys}
                reviewedToday={settings.lastReviewDate === today}
                todayExpense={todayExpense}
                todayIncome={todayIncome}
                budgetWarnings={budgetWarnings}
                insights={insights}
                budgetAlertInsights={budgetAlertInsights}
                dueBills={dueBillAlerts}
                onAddGoal={addGoal}
                onUpdateGoal={updateGoal}
                onContributeGoal={contributeGoal}
                onWithdrawGoal={withdrawGoal}
                onDeleteGoal={deleteGoal}
                onAddRecurring={addRecurring}
                onUpdateRecurring={updateRecurring}
                onDeleteRecurring={deleteRecurring}
                onAddScheduled={addScheduled}
                onUpdateScheduled={updateScheduled}
                onDeleteScheduled={deleteScheduled}
                onUpdateDebtPlan={updateDebtPlan}
                onDismissSubscription={(key) =>
                  patchSettings({
                    dismissedSubscriptionKeys: [
                      ...settings.dismissedSubscriptionKeys,
                      key,
                    ],
                  })
                }
                onMarkReviewed={() => {
                  markReviewed()
                  notifySuccess('Review marked complete')
                }}
                onOpenReports={() => setMobileTab('reports')}
              />
            )}

            {mobileTab === 'reports' && (
              <ReportsScreen
                transactions={scopedTx}
                categories={categories}
                accounts={accounts}
                monthKey={monthKey}
                hidden={hidden}
                currency={settings.baseCurrency}
                onBack={() => setMobileTab('plan')}
              />
            )}

            {mobileTab === 'activity' && (
              <>
                <div className="page-intro">
                  <h2 className="page-title">Activity</h2>
                  <p className="page-subtitle">
                    Operations for the selected time interval.
                  </p>
                </div>
                <div className="activity-toolbar">
                  <div className="activity-scope-row">
                    {activityFilterBar}
                    <ActivityPeriodBar
                      range={activityRange}
                      onChange={setActivityRange}
                      onOpenPicker={() => setTimeIntervalOpen(true)}
                    />
                  </div>
                  <ActivityFilters
                    value={activityFilters}
                    onChange={setActivityFilters}
                    categories={categories}
                  />
                </div>
                {txSection}
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </motion.main>

      {isMobile && (
        <BottomNav active={mobileTab} onChange={handleNavChange} />
      )}

      <AnimatePresence>{bulkActionBar}</AnimatePresence>

      {quickAddSheet}
      {editSheet}
      {transferSheet}
      {adjustmentSheet}

      <TimeIntervalSheet
        open={timeIntervalOpen}
        value={activityRange}
        onClose={() => setTimeIntervalOpen(false)}
        onChange={setActivityRange}
      />

      <TimeIntervalSheet
        open={budgetIntervalOpen}
        value={budgetRange}
        onClose={() => setBudgetIntervalOpen(false)}
        onChange={setBudgetRange}
      />

      <ConfirmDialog
        open={exitConfirmOpen}
        title="Leave Daniel?"
        description="Are you sure you want to leave the app?"
        confirmLabel="Leave"
        cancelLabel="Stay"
        danger
        onConfirm={handleConfirmExit}
        onCancel={handleCancelExit}
      />

      <ConfirmDialog
        open={Boolean(conflict)}
        title="Sync conflict"
        description={
          conflict
            ? `This device and the cloud both changed since the last sync (${
                lastSyncedAt
                  ? new Date(lastSyncedAt).toLocaleString()
                  : 'unknown'
              }). Cloud copy updated ${new Date(
                conflict.remoteUpdatedAt,
              ).toLocaleString()}. Keeping this device overwrites the cloud; using cloud replaces everything on this device.`
            : undefined
        }
        confirmLabel="Keep this device"
        cancelLabel="Use cloud"
        onConfirm={() => {
          void resolveConflict('local')
          notifySuccess('Kept this device — cloud overwritten')
        }}
        onCancel={() => {
          void resolveConflict('remote')
          notifySuccess('Loaded cloud copy')
        }}
      />

      <BulkEditSheet
        open={bulkEditOpen}
        selectedIds={selectedTxIds}
        transactions={transactions}
        accounts={accounts}
        categories={categories}
        onClose={() => setBulkEditOpen(false)}
        onApply={(patch) => {
          bulkUpdateTransactions(selectedTxIds, patch)
          setSelectedTxIds([])
          notifySuccess('Updated')
        }}
      />

      <ConfirmHost />
      <UpdatePrompt />
      <Toaster theme={resolved} />
    </div>
  )
}

export default App
