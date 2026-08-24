import type {
  AppSettings,
  BudgetAccount,
  CategorizationRule,
  Category,
  CategoryBudget,
  DebtPlan,
  FxRate,
  Goal,
  RecurringRule,
  ScheduledTransaction,
  Transaction,
} from '@/types'
import { getSupabase } from './supabase'

export interface CloudBudgetPayload {
  accounts: BudgetAccount[]
  categories: Category[]
  transactions: Transaction[]
  budgets: CategoryBudget[]
  recurring: RecurringRule[]
  goals: Goal[]
  settings: AppSettings
  fxRates?: FxRate[]
  rules?: CategorizationRule[]
  scheduled?: ScheduledTransaction[]
  debtPlans?: DebtPlan[]
}

export interface CloudBudgetRow {
  user_id: string
  payload: CloudBudgetPayload
  updated_at: string
}

export function buildCloudPayload(data: CloudBudgetPayload): CloudBudgetPayload {
  return {
    accounts: data.accounts,
    categories: data.categories,
    transactions: data.transactions,
    budgets: data.budgets,
    recurring: data.recurring,
    goals: data.goals,
    settings: data.settings,
    fxRates: data.fxRates ?? [],
    rules: data.rules ?? [],
    scheduled: data.scheduled ?? [],
    debtPlans: data.debtPlans ?? [],
  }
}

function isPayload(value: unknown): value is CloudBudgetPayload {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  return (
    Array.isArray(v.accounts) &&
    Array.isArray(v.categories) &&
    Array.isArray(v.transactions) &&
    Array.isArray(v.budgets) &&
    Array.isArray(v.recurring) &&
    Array.isArray(v.goals) &&
    v.settings !== null &&
    typeof v.settings === 'object'
  )
}

export async function fetchCloudBudget(
  userId: string,
): Promise<CloudBudgetRow | null> {
  const supabase = getSupabase()
  if (!supabase) return null

  const { data, error } = await supabase
    .from('user_budgets')
    .select('user_id, payload, updated_at')
    .eq('user_id', userId)
    .maybeSingle()

  if (error) throw error
  if (!data) return null
  if (!isPayload(data.payload)) {
    throw new Error('Invalid cloud budget payload')
  }

  return {
    user_id: data.user_id as string,
    payload: data.payload,
    updated_at: data.updated_at as string,
  }
}

export async function upsertCloudBudget(
  userId: string,
  payload: CloudBudgetPayload,
  updatedAt = new Date().toISOString(),
): Promise<CloudBudgetRow> {
  const supabase = getSupabase()
  if (!supabase) throw new Error('Cloud sync is not configured')

  const body = {
    user_id: userId,
    payload: buildCloudPayload(payload),
    updated_at: updatedAt,
  }

  const { data, error } = await supabase
    .from('user_budgets')
    .upsert(body, { onConflict: 'user_id' })
    .select('user_id, payload, updated_at')
    .single()

  if (error) throw error
  if (!isPayload(data.payload)) {
    throw new Error('Invalid cloud budget payload after save')
  }

  return {
    user_id: data.user_id as string,
    payload: data.payload,
    updated_at: data.updated_at as string,
  }
}

export function cloudIsNewer(
  cloudUpdatedAt: string | null | undefined,
  localKnownAt: string | null | undefined,
): boolean {
  if (!cloudUpdatedAt) return false
  if (!localKnownAt) return true
  return Date.parse(cloudUpdatedAt) > Date.parse(localKnownAt)
}

export function syncErrorMessage(err: unknown): string {
  if (err && typeof err === 'object' && 'message' in err) {
    const e = err as { message?: unknown; code?: unknown }
    const message = typeof e.message === 'string' ? e.message : 'Sync failed'
    const code = typeof e.code === 'string' ? e.code : null
    return code ? `${message} (${code})` : message
  }
  if (err instanceof Error) return err.message
  return 'Sync failed'
}
