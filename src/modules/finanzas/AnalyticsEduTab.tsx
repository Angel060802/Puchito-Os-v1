import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BookOpen, TrendingUp } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { computeFinanceSummary } from '../../lib/financeEngine';
import { formatMonthLabel, formatMXN, formatMXNCompact } from '../../lib/format';
import { FINANCIAL_EDUCATION_ITEMS } from '../../lib/types';
import { EmptyState } from '../../components/ui/Primitives';

const PIE_COLORS = ['#8B5CF6', '#34D399', '#FBBF24', '#F87171', '#60A5FA', '#A78BFA', '#FB923C', '#94A3B8'];

export const AnalyticsTab: React.FC<{ selectedMonth: string }> = ({ selectedMonth }) => {
  const { transactions, receivables, debts, budgets, savingsGoals } = useData();
  const summary = useMemo(
    () => computeFinanceSummary(transactions, receivables, debts, budgets, savingsGoals, selectedMonth),
    [transactions, receivables, debts, budgets, savingsGoals, selectedMonth]
  );

  const obligationData = [
    { name: 'Efectivo disponible', monto: Math.max(0, summary.availableCash) },
    { name: 'Ahorro acumulado', monto: summary.totalSaved },
    { name: 'Me deben', monto: summary.totalReceivablesPending },
    { name: 'Yo debo', monto: summary.totalDebtsPending },
  ];

  const hasAnyData = transactions.length > 0 || receivables.length > 0 || debts.length > 0 || savingsGoals.length > 0;

  if (!hasAnyData) {
    return (
      <EmptyState
        icon={<TrendingUp className="w-6 h-6" />}
        title="Tus gráficas aparecerán al registrar movimientos"
        description="Aquí verás tu flujo mensual, balance, gastos por categoría, evolución del ahorro y comparativa de cuentas por cobrar vs. deudas."
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-[#12121A] border border-white/8 p-5">
          <p className="text-xs text-[#A1A1B5]">Balance de {formatMonthLabel(selectedMonth)}</p>
          <p className={`mt-1.5 font-mono text-2xl font-bold tabular-nums ${summary.monthlyBalance < 0 ? 'text-red-400' : 'text-emerald-400'}`}>
            {formatMXN(summary.monthlyBalance)}
          </p>
        </div>
        <div className="rounded-2xl bg-[#12121A] border border-white/8 p-5">
          <p className="text-xs text-[#A1A1B5]">Posición neta estimada</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-white tabular-nums">
            {formatMXN(summary.netPosition)}
          </p>
          <p className="text-[11px] text-[#71718A] mt-1">Efectivo + ahorro + me deben - yo debo</p>
        </div>
        <div className="rounded-2xl bg-[#12121A] border border-white/8 p-5">
          <p className="text-xs text-[#A1A1B5]">Cuentas por cobrar vs. deudas</p>
          <p className="mt-1.5 font-mono text-sm font-semibold text-emerald-400 tabular-nums">
            +{formatMXN(summary.totalReceivablesPending)} por cobrar
          </p>
          <p className="font-mono text-sm font-semibold text-red-400 tabular-nums">
            -{formatMXN(summary.totalDebtsPending)} por pagar
          </p>
        </div>
      </div>

      {/* Bar chart: 6-month income vs expense */}
      <div className="rounded-2xl bg-[#12121A] border border-white/8 p-5">
        <h3 className="font-display text-base font-semibold text-white mb-1">
          Ingresos vs. gastos (últimos 6 meses)
        </h3>
        <p className="text-xs text-[#A1A1B5] mb-4">
          Solo movimientos ordinarios. Excluye préstamos y transferencias de ahorro.
        </p>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={summary.monthlySeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="label" stroke="#A1A1B5" fontSize={12} />
              <YAxis stroke="#A1A1B5" fontSize={11} tickFormatter={(v) => formatMXNCompact(v)} width={72} />
              <Tooltip
                contentStyle={{ backgroundColor: '#181822', borderColor: 'rgba(255,255,255,0.12)', borderRadius: 12, color: '#F4F4F6' }}
                formatter={(val) => formatMXN(Number(val))}
              />
              <Legend wrapperStyle={{ fontSize: 12, color: '#A1A1B5' }} />
              <Bar dataKey="ingresos" name="Ingresos" fill="#34D399" radius={[6, 6, 0, 0]} />
              <Bar dataKey="gastos" name="Gastos" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Category breakdown + Patrimony snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-[#12121A] border border-white/8 p-5">
          <h3 className="font-display text-base font-semibold text-white mb-1">
            Gastos por categoría ({formatMonthLabel(selectedMonth)})
          </h3>
          {summary.expensesByCategory.length === 0 ? (
            <p className="text-sm text-[#71718A] py-12 text-center">No hay gastos ordinarios este mes.</p>
          ) : (
            <div className="h-72 w-full mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={summary.expensesByCategory}
                    dataKey="amount"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={92}
                    paddingAngle={2}
                  >
                    {summary.expensesByCategory.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#181822', borderColor: 'rgba(255,255,255,0.12)', borderRadius: 12, color: '#F4F4F6' }}
                    formatter={(val) => formatMXN(Number(val))}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, color: '#D4D4E0' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-[#12121A] border border-white/8 p-5">
          <h3 className="font-display text-base font-semibold text-white mb-1">
            Panorama financiero actual
          </h3>
          <p className="text-xs text-[#A1A1B5] mb-4">Comparativa real de liquidez, ahorro y compromisos.</p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={obligationData} layout="vertical" margin={{ top: 4, right: 16, left: 10, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis type="number" stroke="#A1A1B5" fontSize={11} tickFormatter={(v) => formatMXNCompact(v)} />
                <YAxis type="category" dataKey="name" stroke="#D4D4E0" fontSize={11} width={118} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#181822', borderColor: 'rgba(255,255,255,0.12)', borderRadius: 12, color: '#F4F4F6' }}
                  formatter={(val) => formatMXN(Number(val))}
                />
                <Bar dataKey="monto" name="Monto" radius={[0, 6, 6, 0]}>
                  {obligationData.map((item, i) => (
                    <Cell key={item.name} fill={['#8B5CF6', '#60A5FA', '#34D399', '#F87171'][i]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export const EducationTab: React.FC = () => (
  <div className="space-y-5">
    <div className="rounded-2xl bg-[#12121A] border border-white/8 p-5">
      <div className="flex items-center gap-3">
        <BookOpen className="w-5 h-5 text-violet-400 shrink-0" />
        <div>
          <h3 className="font-display text-lg font-semibold text-white">Educación financiera práctica</h3>
          <p className="text-xs text-[#A1A1B5]">Consejos sencillos y retos cortos para avanzar a tu propio ritmo.</p>
        </div>
      </div>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {FINANCIAL_EDUCATION_ITEMS.map((item) => (
        <div key={item.id} className="rounded-2xl bg-[#12121A] border border-white/8 p-5 flex flex-col justify-between gap-4">
          <div>
            <h4 className="font-display text-base font-semibold text-white">{item.title}</h4>
            <p className="mt-2 text-sm text-[#D4D4E0] leading-relaxed">{item.summary}</p>
          </div>
          <p className="text-xs text-violet-300 pt-3 border-t border-white/6 font-medium">
            {item.challenge}
          </p>
        </div>
      ))}
    </div>
  </div>
);
