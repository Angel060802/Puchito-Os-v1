import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useData } from '../context/DataContext';
import { computeFinanceSummary } from '../lib/financeEngine';
import { formatMonthLabel, formatMXN, getCurrentMonthMX, shiftMonth } from '../lib/format';
import { MovimientosTab } from './finanzas/MovimientosTab';
import { DebtsReceivablesTab } from './finanzas/DebtsReceivablesTab';
import { BudgetsTab, SavingsTab } from './finanzas/BudgetsSavingsTab';
import { AnalyticsTab, EducationTab } from './finanzas/AnalyticsEduTab';

export type FinanzasSubTab =
  | 'movimientos'
  | 'me_deben'
  | 'yo_debo'
  | 'presupuestos'
  | 'ahorro'
  | 'graficas'
  | 'educacion';

const TABS: { id: FinanzasSubTab; label: string }[] = [
  { id: 'movimientos', label: 'Movimientos' },
  { id: 'me_deben', label: 'Me deben' },
  { id: 'yo_debo', label: 'Yo debo' },
  { id: 'presupuestos', label: 'Presupuestos' },
  { id: 'ahorro', label: 'Ahorro' },
  { id: 'graficas', label: 'Gráficas' },
  { id: 'educacion', label: 'Educación' },
];

export const FinanzasView: React.FC<{ initialTab?: string }> = ({ initialTab }) => {
  const { transactions, receivables, debts, budgets, savingsGoals } = useData();
  const [subTab, setSubTab] = useState<FinanzasSubTab>(
    TABS.some((t) => t.id === initialTab) ? (initialTab as FinanzasSubTab) : 'movimientos'
  );
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthMX());

  const summary = useMemo(
    () => computeFinanceSummary(transactions, receivables, debts, budgets, savingsGoals, selectedMonth),
    [transactions, receivables, debts, budgets, savingsGoals, selectedMonth]
  );

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header & Month selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Finanzas</h1>
          <p className="text-xs text-[#A1A1B5] mt-0.5">
            Efectivo disponible real: <span className="font-mono text-white font-semibold tabular-nums">{formatMXN(summary.availableCash)}</span> · Moneda MXN
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-xl bg-[#12121A] border border-white/8 p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setSelectedMonth((m) => shiftMonth(m, -1))}
            aria-label="Mes anterior"
            className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-[#A1A1B5] hover:text-white hover:bg-white/8 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-3 text-xs font-semibold text-white whitespace-nowrap min-w-[125px] text-center">
            {formatMonthLabel(selectedMonth)}
          </span>
          <button
            type="button"
            onClick={() => setSelectedMonth((m) => shiftMonth(m, 1))}
            aria-label="Mes siguiente"
            className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-[#A1A1B5] hover:text-white hover:bg-white/8 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable sub-tab strip for iPhone */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              subTab === t.id
                ? 'bg-violet-600 text-white'
                : 'bg-[#12121A] text-[#A1A1B5] border border-white/8 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Compact monthly strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl bg-[#12121A] border border-white/8 px-4 py-3">
          <p className="text-[11px] text-[#71718A]">Efectivo disponible</p>
          <p className={`font-mono text-base font-bold tabular-nums mt-0.5 ${summary.availableCash < 0 ? 'text-red-400' : 'text-white'}`}>
            {formatMXN(summary.availableCash)}
          </p>
        </div>
        <div className="rounded-xl bg-[#12121A] border border-white/8 px-4 py-3">
          <p className="text-[11px] text-[#71718A]">Ingresos del mes</p>
          <p className="font-mono text-base font-bold text-emerald-400 tabular-nums mt-0.5">
            {formatMXN(summary.monthlyIncome)}
          </p>
        </div>
        <div className="rounded-xl bg-[#12121A] border border-white/8 px-4 py-3">
          <p className="text-[11px] text-[#71718A]">Gastos del mes</p>
          <p className="font-mono text-base font-bold text-red-400 tabular-nums mt-0.5">
            {formatMXN(summary.monthlyExpense)}
          </p>
        </div>
        <div className="rounded-xl bg-[#12121A] border border-white/8 px-4 py-3">
          <p className="text-[11px] text-[#71718A]">Me deben / Yo debo</p>
          <p className="font-mono text-xs font-semibold tabular-nums mt-1">
            <span className="text-emerald-400">+{formatMXN(summary.totalReceivablesPending)}</span>
            <span className="text-[#71718A]"> / </span>
            <span className="text-red-400">-{formatMXN(summary.totalDebtsPending)}</span>
          </p>
        </div>
      </div>

      {/* Tab Body */}
      {subTab === 'movimientos' && <MovimientosTab selectedMonth={selectedMonth} />}
      {subTab === 'me_deben' && <DebtsReceivablesTab mode="receivables" />}
      {subTab === 'yo_debo' && <DebtsReceivablesTab mode="debts" />}
      {subTab === 'presupuestos' && <BudgetsTab selectedMonth={selectedMonth} />}
      {subTab === 'ahorro' && <SavingsTab />}
      {subTab === 'graficas' && <AnalyticsTab selectedMonth={selectedMonth} />}
      {subTab === 'educacion' && <EducationTab />}
    </div>
  );
};
