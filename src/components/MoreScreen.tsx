import { useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowLeftRight,
  BookOpen,
  ChevronRight,
  Cloud,
  Download,
  Image,
  Palette,
  Shield,
  SlidersHorizontal,
  Wallet,
} from 'lucide-react'
import type { SyncState } from '@/hooks/useCloudSync'
import { tabPageVariants, tabTransition } from '@/lib/motion'
import { BackupPanel } from './BackupPanel'
import { HelpScreen } from './HelpScreen'
import { PrivacyPanel } from './PrivacyPanel'
import { ReceiptGallery } from './ReceiptGallery'
import { SyncPanel } from './SyncPanel'
import { ThemeCustomizer } from './ThemeCustomizer'
import { paletteLabel } from '@/lib/themes'
import type {
  AppSettings,
  BudgetAccount,
  CategorizationRule,
  Category,
  CategoryBudget,
  ColorPalette,
  DebtPlan,
  FxRate,
  Goal,
  RecurringRule,
  ScheduledTransaction,
  ThemeMode,
  Transaction,
} from '@/types'

type SettingsSection =
  | 'appearance'
  | 'privacy'
  | 'sync'
  | 'backup'
  | 'receipts'
  | 'help'

interface MoreScreenProps {
  accounts: BudgetAccount[]
  categories: Category[]
  transactions: Transaction[]
  budgets: CategoryBudget[]
  recurring: RecurringRule[]
  goals: Goal[]
  fxRates: FxRate[]
  rules: CategorizationRule[]
  scheduled: ScheduledTransaction[]
  debtPlans: DebtPlan[]
  settings: AppSettings
  onOpenAccounts?: () => void
  onTransfer?: () => void
  onAdjust?: () => void
  onSetTheme: (theme: ThemeMode) => void
  onSetPalette: (palette: ColorPalette) => void
  onToggleHidden: (hidden: boolean) => void
  onPatchSettings: (patch: Partial<AppSettings>) => void
  onReplace: (data: {
    accounts: BudgetAccount[]
    categories: Category[]
    transactions: Transaction[]
    budgets: CategoryBudget[]
    recurring: RecurringRule[]
    goals: Goal[]
    fxRates?: FxRate[]
    rules?: CategorizationRule[]
    scheduled?: ScheduledTransaction[]
    debtPlans?: DebtPlan[]
    settings?: Partial<AppSettings>
  }) => void
  onEditTransaction?: (id: string) => void
  sync?:
    | {
        mode: 'signed-in'
        email: string | undefined
        syncState: SyncState
        lastSyncedAt: string | null
        syncError: string | null
        pendingLocalChanges?: boolean
        hasConflict?: boolean
        conflictRemoteAt?: string | null
        onSyncNow: () => void
        onSignOut: () => void
        onChangePassword?: (
          currentPassword: string,
          newPassword: string,
        ) => Promise<void>
      }
    | {
        mode: 'guest'
        onSignIn: () => void
      }
}

const THEME_LABEL: Record<ThemeMode, string> = {
  light: 'Light',
  dark: 'Dark',
  system: 'System',
}

const SECTION_TITLE: Record<SettingsSection, string> = {
  appearance: 'Appearance',
  privacy: 'Privacy',
  sync: 'Cloud sync',
  backup: 'Backup',
  receipts: 'Receipts',
  help: 'Help',
}

function SettingsRow({
  icon,
  iconTone,
  label,
  value,
  onClick,
}: {
  icon: ReactNode
  iconTone: string
  label: string
  value?: string
  onClick: () => void
}) {
  return (
    <button type="button" className="settings-row" onClick={onClick}>
      <span className={`settings-row-icon ${iconTone}`} aria-hidden>
        {icon}
      </span>
      <span className="settings-row-label">{label}</span>
      {value ? <span className="settings-row-value">{value}</span> : null}
      <ChevronRight size={16} strokeWidth={2} className="settings-row-chevron" aria-hidden />
    </button>
  )
}

function SettingsGroup({
  title,
  children,
}: {
  title?: string
  children: ReactNode
}) {
  return (
    <section className="settings-group">
      {title ? <h3 className="settings-group-title">{title}</h3> : null}
      <div className="settings-group-card">{children}</div>
    </section>
  )
}

export function MoreScreen({
  accounts,
  categories,
  transactions,
  budgets,
  recurring,
  goals,
  fxRates,
  rules,
  settings,
  onOpenAccounts,
  onTransfer,
  onAdjust,
  onSetTheme,
  onSetPalette,
  onToggleHidden,
  onPatchSettings,
  onReplace,
  onEditTransaction,
  sync,
}: MoreScreenProps) {
  const reduce = useReducedMotion()
  const [section, setSection] = useState<SettingsSection | null>(null)

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [section])

  const detail = section ? (
    <>
      <div className="page-intro settings-detail-head">
        <button
          type="button"
          className="manage-btn"
          onClick={() => setSection(null)}
        >
          <ArrowLeft size={14} strokeWidth={2.25} aria-hidden />
          Back
        </button>
        <h2 className="page-title">{SECTION_TITLE[section]}</h2>
      </div>

      {section === 'appearance' && (
        <ThemeCustomizer
          mode={settings.theme}
          palette={settings.palette}
          onSetMode={onSetTheme}
          onSetPalette={onSetPalette}
        />
      )}
      {section === 'privacy' && (
        <PrivacyPanel
          settings={settings}
          embedded
          onToggleHidden={onToggleHidden}
          onPatchSettings={onPatchSettings}
        />
      )}
      {section === 'sync' && sync && (
        <SyncPanel
          {...(sync.mode === 'signed-in'
            ? {
                mode: 'signed-in' as const,
                email: sync.email,
                syncState: sync.syncState,
                lastSyncedAt: sync.lastSyncedAt,
                syncError: sync.syncError,
                pendingLocalChanges: sync.pendingLocalChanges,
                hasConflict: sync.hasConflict,
                conflictRemoteAt: sync.conflictRemoteAt,
                onSyncNow: sync.onSyncNow,
                onSignOut: sync.onSignOut,
                onChangePassword: sync.onChangePassword,
              }
            : {
                mode: 'guest' as const,
                onSignIn: sync.onSignIn,
              })}
        />
      )}
      {section === 'backup' && (
        <BackupPanel
          accounts={accounts}
          categories={categories}
          transactions={transactions}
          budgets={budgets}
          recurring={recurring}
          goals={goals}
          fxRates={fxRates}
          rules={rules}
          settings={settings}
          embedded
          onPatchSettings={onPatchSettings}
          onReplace={onReplace}
        />
      )}
      {section === 'receipts' && (
        <ReceiptGallery
          transactions={transactions}
          currency={settings.baseCurrency}
          onOpenTransaction={onEditTransaction}
        />
      )}
      {section === 'help' && <HelpScreen />}
    </>
  ) : null

  const root = (
    <>
      <div className="page-intro">
        <h2 className="page-title">More</h2>
        <p className="page-subtitle">Accounts, appearance, backup, and sync.</p>
      </div>

      <SettingsGroup title="Money">
        {onOpenAccounts ? (
          <SettingsRow
            icon={<Wallet size={18} strokeWidth={2} />}
            iconTone="tone-red"
            label="Accounts"
            value={`${accounts.length}`}
            onClick={onOpenAccounts}
          />
        ) : null}
        {onTransfer ? (
          <SettingsRow
            icon={<ArrowLeftRight size={18} strokeWidth={2} />}
            iconTone="tone-amber"
            label="Transfer"
            onClick={onTransfer}
          />
        ) : null}
        {onAdjust ? (
          <SettingsRow
            icon={<SlidersHorizontal size={18} strokeWidth={2} />}
            iconTone="tone-slate"
            label="Adjust balance"
            onClick={onAdjust}
          />
        ) : null}
        <SettingsRow
          icon={<Image size={18} strokeWidth={2} />}
          iconTone="tone-rose"
          label="Receipt gallery"
          onClick={() => setSection('receipts')}
        />
      </SettingsGroup>

      <SettingsGroup title="Settings">
        <SettingsRow
          icon={<Palette size={18} strokeWidth={2} />}
          iconTone="tone-violet"
          label="Appearance"
          value={`${THEME_LABEL[settings.theme]} · ${paletteLabel(settings.palette)}`}
          onClick={() => setSection('appearance')}
        />
        <SettingsRow
          icon={<Shield size={18} strokeWidth={2} />}
          iconTone="tone-slate"
          label="Privacy"
          value={settings.pinEnabled ? 'PIN on' : settings.balancesHidden ? 'Hidden' : 'Open'}
          onClick={() => setSection('privacy')}
        />
        {sync ? (
          <SettingsRow
            icon={<Cloud size={18} strokeWidth={2} />}
            iconTone="tone-sky"
            label="Cloud sync"
            value={sync.mode === 'signed-in' ? 'Signed in' : 'Local only'}
            onClick={() => setSection('sync')}
          />
        ) : null}
        <SettingsRow
          icon={<Download size={18} strokeWidth={2} />}
          iconTone="tone-forest"
          label="Backup"
          onClick={() => setSection('backup')}
        />
      </SettingsGroup>

      <SettingsGroup title="Support">
        <SettingsRow
          icon={<BookOpen size={18} strokeWidth={2} />}
          iconTone="tone-blue"
          label="Help"
          value="What is · How to"
          onClick={() => setSection('help')}
        />
      </SettingsGroup>
    </>
  )

  return (
    <div className="more-screen">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={section ?? 'root'}
          className="stack-page"
          variants={tabPageVariants}
          initial={reduce ? false : 'enter'}
          animate="center"
          exit={reduce ? undefined : 'exit'}
          transition={reduce ? { duration: 0 } : tabTransition}
        >
          {section ? detail : root}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
