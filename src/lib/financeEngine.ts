import { daysUntil, getCurrentMonthMX, roundMoney, shiftMonth } from './format';
import type {
  BudgetRecord,
  DebtRecord,
  ReceivableRecord,
  SavingsGoalRecord,
  TransactionRecord,
} from './types';

export interface FinanceSummary {
  /** Strictly computed from cash-affecting ledger movements. Excludes pending receivables! */
  availableCash: number;
  /** Only ordinary income (excludes loans received, receivable payments, savings withdrawals, adjustments) */
  monthlyIncome: number;
  /** Only ordinary expense (excludes debt payments, loans given, savings deposits, adjustments) */
  monthlyExpense: number;
  monthlyBalance: number;
  /** Total pending money owed TO the user (NOT included in availableCash) */
  totalReceivablesPending: number;
  /** Total pending money the user OWES */
  totalDebtsPending: number;
  /** Total accumulated across savings goals */
  totalSaved: number;
  /** Net worth estimate: availableCash + totalSaved + receivables - debts */
  netPosition: number;
  /** Expenses by category for the selected month */
  expensesByCategory: { name: string; amount: number }[];
  /** Last 6 months cashflow series */
  monthlySeries: { month: string; label: string; ingresos: number; gastos: number; balance: number }[];
  /** Budget status with 75%, 90%, 100% alert thresholds */
  budgetAlerts: BudgetStatus[];
  /** Upcoming and overdue items across Receivables and Debts */
  upcomingReceivables: UpcomingPayment[];
  upcomingDebts: UpcomingPayment[];
}

export interface BudgetStatus {
  budget: BudgetRecord;
  spent: number;
  remaining: number;
  percentage: number;
  alertLevel: 'ok' | '75' | '90' | '100';
}

export interface UpcomingPayment {
  id: string;
  partyName: string;
  concept: string;
  pendingBalance: number;
  nextPaymentDate?: string;
  daysLeft: number | null;
  status: 'overdue' | 'soon' | 'scheduled' | 'nodate';
}

const MONTH_SHORT = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

function shortMonthLabel(ym: string): string {
  const m = parseInt(ym.slice(5, 7), 10);
  return `${MONTH_SHORT[(m - 1 + 12) % 12]}`;
}

export function computeFinanceSummary(
  transactions: TransactionRecord[],
  receivables: ReceivableRecord[],
  debts: DebtRecord[],
  budgets: BudgetRecord[],
  savingsGoals: SavingsGoalRecord[],
  selectedMonth?: string
): FinanceSummary {
  const month = selectedMonth || getCurrentMonthMX();

  let availableCash = 0;
  let monthlyIncome = 0;
  let monthlyExpense = 0;
  const catMap = new Map<string, number>();

  const monthBuckets = new Map<string, { ingresos: number; gastos: number }>();
  const monthsWindow: string[] = [];
  for (let i = -5; i <= 0; i++) {
    const mk = shiftMonth(month, i);
    monthsWindow.push(mk);
    monthBuckets.set(mk, { ingresos: 0, gastos: 0 });
  }

  for (const tx of transactions) {
    // Rule 1 & 8: Every cash movement contributes its signed cashDelta exactly once
    availableCash += Number(tx.cashDelta) || 0;

    const txMonth = tx.date?.slice(0, 7) || '';
    const bucket = monthBuckets.get(txMonth);

    // Rules 5 & 6: Loans, debt payments, receivables payments, and savings transfers
    // are strictly excluded from ordinary monthly income/expense KPIs!
    if (tx.kind === 'income') {
      if (txMonth === month) monthlyIncome += tx.amount;
      if (bucket) bucket.ingresos += tx.amount;
    } else if (tx.kind === 'expense') {
      if (txMonth === month) {
        monthlyExpense += tx.amount;
        catMap.set(tx.category, roundMoney((catMap.get(tx.category) || 0) + tx.amount));
      }
      if (bucket) bucket.gastos += tx.amount;
    }
  }

  const totalReceivablesPending = roundMoney(
    receivables
      .filter((r) => r.status === 'active')
      .reduce((acc, r) => acc + Math.max(0, Number(r.pendingBalance) || 0), 0)
  );

  const totalDebtsPending = roundMoney(
    debts
      .filter((d) => d.status === 'active')
      .reduce((acc, d) => acc + Math.max(0, Number(d.pendingBalance) || 0), 0)
  );

  const totalSaved = roundMoney(
    savingsGoals.reduce((acc, g) => acc + Math.max(0, Number(g.savedAmount) || 0), 0)
  );

  const expensesByCategory = Array.from(catMap.entries())
    .map(([name, amount]) => ({ name, amount: roundMoney(amount) }))
    .sort((a, b) => b.amount - a.amount);

  const monthlySeries = monthsWindow.map((mk) => {
    const b = monthBuckets.get(mk) || { ingresos: 0, gastos: 0 };
    return {
      month: mk,
      label: shortMonthLabel(mk),
      ingresos: roundMoney(b.ingresos),
      gastos: roundMoney(b.gastos),
      balance: roundMoney(b.ingresos - b.gastos),
    };
  });

  const budgetAlerts: BudgetStatus[] = budgets
    .filter((b) => b.month === month)
    .map((budget) => {
      const spent = roundMoney(catMap.get(budget.category) || 0);
      const remaining = roundMoney(budget.limitAmount - spent);
      const percentage = budget.limitAmount > 0 ? Math.round((spent / budget.limitAmount) * 100) : 0;
      let alertLevel: BudgetStatus['alertLevel'] = 'ok';
      if (percentage >= 100) alertLevel = '100';
      else if (percentage >= 90) alertLevel = '90';
      else if (percentage >= 75) alertLevel = '75';
      return { budget, spent, remaining, percentage, alertLevel };
    })
    .sort((a, b) => b.percentage - a.percentage);

  const classifyUpcoming = (
    id: string,
    partyName: string,
    concept: string,
    pendingBalance: number,
    nextPaymentDate?: string
  ): UpcomingPayment => {
    const d = daysUntil(nextPaymentDate);
    let status: UpcomingPayment['status'] = 'nodate';
    if (d !== null) {
      if (d < 0) status = 'overdue';
      else if (d <= 7) status = 'soon';
      else status = 'scheduled';
    }
    return { id, partyName, concept, pendingBalance: roundMoney(pendingBalance), nextPaymentDate, daysLeft: d, status };
  };

  const upcomingReceivables = receivables
    .filter((r) => r.status === 'active' && r.pendingBalance > 0)
    .map((r) => classifyUpcoming(r.id, r.personName, r.concept, r.pendingBalance, r.nextPaymentDate))
    .sort((a, b) => (a.daysLeft ?? 9999) - (b.daysLeft ?? 9999));

  const upcomingDebts = debts
    .filter((d) => d.status === 'active' && d.pendingBalance > 0)
    .map((d) => classifyUpcoming(d.id, d.creditorName, d.concept, d.pendingBalance, d.nextPaymentDate))
    .sort((a, b) => (a.daysLeft ?? 9999) - (b.daysLeft ?? 9999));

  const cleanCash = roundMoney(availableCash);
  const cleanIncome = roundMoney(monthlyIncome);
  const cleanExpense = roundMoney(monthlyExpense);

  return {
    availableCash: cleanCash,
    monthlyIncome: cleanIncome,
    monthlyExpense: cleanExpense,
    monthlyBalance: roundMoney(cleanIncome - cleanExpense),
    totalReceivablesPending,
    totalDebtsPending,
    totalSaved,
    netPosition: roundMoney(cleanCash + totalSaved + totalReceivablesPending - totalDebtsPending),
    expensesByCategory,
    monthlySeries,
    budgetAlerts,
    upcomingReceivables,
    upcomingDebts,
  };
}
