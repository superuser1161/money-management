import { BarChart3, ChevronRight } from "lucide-react";
import type { Insight } from "@/lib/insights";
import { detectSubscriptions } from "@/lib/subscriptions";
import { AlertBanner, type DueBill } from "./AlertBanner";
import { CashflowCalendar } from "./CashflowCalendar";
import { DebtPlanner } from "./DebtPlanner";
import { GoalsManager } from "./GoalsManager";
import { InsightCards } from "./InsightCards";
import { RecurringManager } from "./RecurringManager";
import { ReviewCard } from "./ReviewCard";
import { ScheduledManager } from "./ScheduledManager";
import { SubscriptionsPanel } from "./SubscriptionsPanel";
import type {
  BudgetAccount,
  Category,
  DebtPlan,
  Goal,
  RecurringRule,
  ScheduledTransaction,
  Transaction,
} from "@/types";

interface PlanScreenProps {
  goals: Goal[];
  accounts: BudgetAccount[];
  categories: Category[];
  recurring: RecurringRule[];
  scheduled: ScheduledTransaction[];
  debtPlans: DebtPlan[];
  balances: Record<string, number>;
  transactions: Transaction[];
  monthKey: string;
  defaultAccountId: string;
  baseCurrency: string;
  dismissedSubscriptionKeys: string[];
  reviewedToday: boolean;
  todayExpense: number;
  todayIncome: number;
  budgetWarnings: number;
  insights: Insight[];
  budgetAlertInsights: Insight[];
  dueBills: DueBill[];
  onAddGoal: (input: {
    name: string;
    targetAmount: number;
    currentAmount?: number;
    accountId?: string;
    deadline?: string;
  }) => void;
  onUpdateGoal: (
    id: string,
    patch: Partial<Omit<Goal, "id" | "createdAt">>,
  ) => void;
  onContributeGoal: (id: string, amount: number, accountId: string) => boolean;
  onWithdrawGoal: (id: string, amount: number, accountId: string) => boolean;
  onDeleteGoal: (id: string) => void;
  onAddRecurring: (input: Omit<RecurringRule, "id">) => void;
  onUpdateRecurring: (
    id: string,
    patch: Partial<Omit<RecurringRule, "id">>,
  ) => void;
  onDeleteRecurring: (id: string) => void;
  onAddScheduled: (
    input: Omit<ScheduledTransaction, "id" | "status">,
  ) => void;
  onUpdateScheduled: (
    id: string,
    patch: Partial<Omit<ScheduledTransaction, "id">>,
  ) => void;
  onDeleteScheduled: (id: string) => void;
  onUpdateDebtPlan: (patch: Partial<Omit<DebtPlan, "id">>) => void;
  onDismissSubscription: (key: string) => void;
  onMarkReviewed: () => void;
  onOpenReports: () => void;
}

export function PlanScreen({
  goals,
  accounts,
  categories,
  recurring,
  scheduled,
  debtPlans,
  balances,
  transactions,
  monthKey,
  defaultAccountId,
  baseCurrency,
  dismissedSubscriptionKeys,
  reviewedToday,
  todayExpense,
  todayIncome,
  budgetWarnings,
  insights,
  budgetAlertInsights,
  dueBills,
  onAddGoal,
  onUpdateGoal,
  onContributeGoal,
  onWithdrawGoal,
  onDeleteGoal,
  onAddRecurring,
  onUpdateRecurring,
  onDeleteRecurring,
  onAddScheduled,
  onUpdateScheduled,
  onDeleteScheduled,
  onUpdateDebtPlan,
  onDismissSubscription,
  onMarkReviewed,
  onOpenReports,
}: PlanScreenProps) {
  const suggestions = detectSubscriptions(
    transactions,
    dismissedSubscriptionKeys,
  );
  const debtPlan = debtPlans[0];

  return (
    <div className="plan-screen">
      <div className="page-intro">
        <h2 className="page-title">Plan</h2>
        <p className="page-subtitle">
          Goals, bills, debts, and a clearer view of the month ahead.
        </p>
      </div>

      <div className="plan-section">
        <AlertBanner budgetInsights={budgetAlertInsights} dueBills={dueBills} />

        <button
          type="button"
          className="plan-reports-row"
          onClick={onOpenReports}
        >
          <span className="plan-reports-icon" aria-hidden>
            <BarChart3 size={18} strokeWidth={2} />
          </span>
          <span className="plan-reports-copy">
            <strong>Reports</strong>
            <span>Trends, merchants, and monthly breakdown</span>
          </span>
          <ChevronRight size={16} strokeWidth={2} aria-hidden />
        </button>
      </div>

      <div className="plan-main-grid plan-section">
        <GoalsManager
          goals={goals}
          accounts={accounts}
          defaultAccountId={defaultAccountId}
          onAdd={onAddGoal}
          onUpdate={onUpdateGoal}
          onContribute={onContributeGoal}
          onWithdraw={onWithdrawGoal}
          onDelete={onDeleteGoal}
        />

        <RecurringManager
          rules={recurring}
          accounts={accounts}
          categories={categories}
          defaultAccountId={defaultAccountId}
          onAdd={onAddRecurring}
          onUpdate={onUpdateRecurring}
          onDelete={onDeleteRecurring}
        />
      </div>

      <div className="plan-main-grid plan-section">
        <ScheduledManager
          items={scheduled}
          accounts={accounts}
          categories={categories}
          defaultAccountId={defaultAccountId}
          currency={baseCurrency}
          onAdd={onAddScheduled}
          onUpdate={onUpdateScheduled}
          onDelete={onDeleteScheduled}
        />
        {debtPlan ? (
          <DebtPlanner
            accounts={accounts}
            balances={balances}
            plan={debtPlan}
            currency={baseCurrency}
            onUpdate={onUpdateDebtPlan}
          />
        ) : null}
      </div>

      <div className="plan-section">
        <SubscriptionsPanel
          suggestions={suggestions}
          categories={categories}
          defaultAccountId={defaultAccountId}
          currency={baseCurrency}
          onDismiss={onDismissSubscription}
          onPromote={onAddRecurring}
        />
      </div>

      <div className="home-extras-grid plan-extras">
        <ReviewCard
          reviewedToday={reviewedToday}
          todayExpense={todayExpense}
          todayIncome={todayIncome}
          budgetWarnings={budgetWarnings}
          onComplete={onMarkReviewed}
        />
        <InsightCards insights={insights} />
        <CashflowCalendar
          monthKey={monthKey}
          transactions={transactions}
          recurring={recurring}
        />
      </div>
    </div>
  );
}
