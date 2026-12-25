import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  Compass,
  Gamepad2,
  Heart,
  PiggyBank,
  Plus,
  RefreshCw,
  Target,
  Wallet,
  Briefcase,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { computeFinanceSummary } from '../lib/financeEngine';
import { formatDateMX, formatMXN, formatTodayLongMX, getGreetingTimeMX } from '../lib/format';
import {
  computeLevelFromXp,
  ModuleId,
  MOTIVATIONAL_QUOTES,
} from '../lib/types';

const HERO_IMG = '/src/assets/images/puchito_hero_backdrop_1798162114174.jpg';

interface Props {
  onNavigate: (module: ModuleId, subTab?: string) => void;
}

export const InicioView: React.FC<Props> = ({ onNavigate }) => {
  const {
    profile,
    transactions,
    receivables,
    debts,
    budgets,
    savingsGoals,
    goals,
    tasks,
    updateUserProfile,
  } = useData();

  const [quoteIdx, setQuoteIdx] = useState<number>(() => {
    const saved = profile?.favoriteQuoteIndex;
    if (typeof saved === 'number' && saved >= 0 && saved < MOTIVATIONAL_QUOTES.length) return saved;
    const daySeed = Math.floor(Date.now() / (1000 * 60 * 60 * 24));
    return daySeed % MOTIVATIONAL_QUOTES.length;
  });

  const summary = useMemo(
    () => computeFinanceSummary(transactions, receivables, debts, budgets, savingsGoals),
    [transactions, receivables, debts, budgets, savingsGoals]
  );

  const levelInfo = computeLevelFromXp(profile?.xp ?? 0);
  const activeGoals = goals.filter((g) => g.status === 'active');
  const pendingTasks = tasks.filter((t) => !t.completed);
  const upcomingDebts = summary.upcomingDebts.slice(0, 4);
  const activeReceivables = summary.upcomingReceivables.slice(0, 4);

  const nextQuote = () => {
    const next = (quoteIdx + 1) % MOTIVATIONAL_QUOTES.length;
    setQuoteIdx(next);
    updateUserProfile({ favoriteQuoteIndex: next }).catch(() => {});
  };

  const todayFormatted = formatTodayLongMX();
  const timeGreet = getGreetingTimeMX();

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-[#12121A] border border-white/10 min-h-[210px] sm:min-h-[235px] flex items-end">
        <img
          src={HERO_IMG}
          alt="Vista nocturna de ciudad"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090D] via-[#09090D]/65 to-[#09090D]/25" />
        <div className="relative z-10 w-full p-5 sm:p-7 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-violet-300 capitalize">
              {timeGreet} · {todayFormatted}
            </p>
            <h1 className="mt-1.5 font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight text-balance">
              Bienvenido a tu espacio{profile?.displayName ? `, ${profile.displayName}` : ''}
            </h1>
            <div className="mt-3 flex items-start gap-2.5">
              <p className="text-sm text-[#D4D4E0] leading-relaxed italic">
                “{MOTIVATIONAL_QUOTES[quoteIdx]}”
              </p>
              <button
                type="button"
                onClick={nextQuote}
                title="Cambiar frase"
                aria-label="Cambiar frase motivacional"
                className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg bg-white/8 hover:bg-white/14 text-violet-300 transition-colors cursor-pointer shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Real Level & XP card inside hero */}
          <div className="w-full lg:w-72 rounded-2xl bg-[#0D0D14]/85 backdrop-blur-md border border-white/10 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-[#A1A1B5]">Nivel {levelInfo.level} · {levelInfo.rankTitle}</p>
                <p className="mt-0.5 font-mono text-lg font-bold text-white tabular-nums">
                  {profile?.xp ?? 0} <span className="text-xs font-sans font-normal text-[#A1A1B5]">XP</span>
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-[#A1A1B5]">Racha</p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-violet-300 tabular-nums">
                  {profile?.streakDays ?? 0} {(profile?.streakDays ?? 0) === 1 ? 'día' : 'días'}
                </p>
              </div>
            </div>
            <div className="mt-3 h-2 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-violet-500 transition-all duration-300"
                style={{ width: `${levelInfo.progressPct}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-[#71718A] font-mono tabular-nums">
              {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP para nivel {levelInfo.level + 1}
            </p>
          </div>
        </div>
      </section>

      {/* Primary Financial KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('finanzas', 'movimientos')}
          className="text-left rounded-2xl bg-[#12121A] border border-white/8 hover:border-violet-500/40 p-5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#A1A1B5]">
            <span>Dinero disponible</span>
            <Wallet className="w-4 h-4 text-violet-400" />
          </div>
          <p className={`mt-2.5 font-mono text-2xl font-bold tabular-nums ${summary.availableCash < 0 ? 'text-red-400' : 'text-white'}`}>
            {formatMXN(summary.availableCash)}
          </p>
          <p className="mt-1.5 text-xs text-[#71718A]">
            No incluye lo que te deben
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('finanzas', 'movimientos')}
          className="text-left rounded-2xl bg-[#12121A] border border-white/8 hover:border-emerald-500/40 p-5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#A1A1B5]">
            <span>Ingresos del mes</span>
            <ArrowDownLeft className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="mt-2.5 font-mono text-2xl font-bold text-emerald-400 tabular-nums">
            {formatMXN(summary.monthlyIncome)}
          </p>
          <p className="mt-1.5 text-xs text-[#71718A]">
            Solo ingresos ordinarios
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('finanzas', 'movimientos')}
          className="text-left rounded-2xl bg-[#12121A] border border-white/8 hover:border-red-500/40 p-5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#A1A1B5]">
            <span>Gastos del mes</span>
            <ArrowUpRight className="w-4 h-4 text-red-400" />
          </div>
          <p className="mt-2.5 font-mono text-2xl font-bold text-red-400 tabular-nums">
            {formatMXN(summary.monthlyExpense)}
          </p>
          <p className="mt-1.5 text-xs text-[#71718A]">
            Balance: {formatMXN(summary.monthlyBalance)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('finanzas', 'ahorro')}
          className="text-left rounded-2xl bg-[#12121A] border border-white/8 hover:border-violet-500/40 p-5 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#A1A1B5]">
            <span>Ahorro acumulado</span>
            <PiggyBank className="w-4 h-4 text-violet-300" />
          </div>
          <p className="mt-2.5 font-mono text-2xl font-bold text-white tabular-nums">
            {formatMXN(summary.totalSaved)}
          </p>
          <p className="mt-1.5 text-xs text-[#71718A]">
            {savingsGoals.length} {savingsGoals.length === 1 ? 'meta' : 'metas'} de ahorro
          </p>
        </button>
      </section>

      {/* Quick Actions */}
      <section>
        <h2 className="font-display text-base font-semibold text-[#F4F4F6] mb-3">Accesos rápidos</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Movimiento', icon: Plus, mod: 'finanzas' as ModuleId, tab: 'movimientos' },
            { label: 'Me deben', icon: ArrowDownLeft, mod: 'finanzas' as ModuleId, tab: 'me_deben' },
            { label: 'Yo debo', icon: ArrowUpRight, mod: 'finanzas' as ModuleId, tab: 'yo_debo' },
            { label: 'Metas', icon: Target, mod: 'metas' as ModuleId },
            { label: 'Trabajo', icon: Briefcase, mod: 'trabajo' as ModuleId },
            { label: 'Bienestar', icon: Compass, mod: 'bienestar' as ModuleId },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => onNavigate(item.mod, item.tab)}
                className="min-h-[56px] px-4 py-3 rounded-2xl bg-[#12121A] hover:bg-[#1A1A26] border border-white/8 hover:border-violet-500/40 flex items-center gap-2.5 text-sm font-medium text-[#E4E4EC] transition-colors cursor-pointer"
              >
                <Icon className="w-4 h-4 text-violet-400 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Two-Column Action Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Upcoming payments ("Yo Debo") */}
        <div className="rounded-2xl bg-[#12121A] border border-white/8 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-white">Próximos pagos (Yo debo)</h3>
              <p className="text-xs text-[#A1A1B5] mt-0.5 tabular-nums">
                Total pendiente: {formatMXN(summary.totalDebtsPending)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('finanzas', 'yo_debo')}
              className="text-xs font-medium text-violet-300 hover:text-violet-200 flex items-center gap-1 cursor-pointer"
            >
              Ver todo <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {upcomingDebts.length === 0 ? (
            <p className="text-sm text-[#71718A] py-4">
              No tienes pagos pendientes registrados. Cuando agregues una obligación aparecerá aquí.
            </p>
          ) : (
            <div className="divide-y divide-white/6">
              {upcomingDebts.map((item) => (
                <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#F4F4F6] truncate">{item.partyName}</p>
                    <p className="text-xs text-[#A1A1B5] truncate">
                      {item.concept} · {item.nextPaymentDate ? formatDateMX(item.nextPaymentDate) : 'Sin fecha'}
                      {item.status === 'overdue' && ' · Vencido'}
                      {item.status === 'soon' && ' · Próximo'}
                    </p>
                  </div>
                  <span className={`font-mono text-sm font-semibold tabular-nums shrink-0 ${item.status === 'overdue' ? 'text-red-400' : 'text-white'}`}>
                    {formatMXN(item.pendingBalance)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* People who owe you ("Me deben") */}
        <div className="rounded-2xl bg-[#12121A] border border-white/8 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-white">Personas que te deben</h3>
              <p className="text-xs text-[#A1A1B5] mt-0.5 tabular-nums">
                Por cobrar: {formatMXN(summary.totalReceivablesPending)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('finanzas', 'me_deben')}
              className="text-xs font-medium text-violet-300 hover:text-violet-200 flex items-center gap-1 cursor-pointer"
            >
              Ver todo <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {activeReceivables.length === 0 ? (
            <p className="text-sm text-[#71718A] py-4">
              Aún no hay cuentas por cobrar activas. Registra préstamos o ventas a plazos en “Me deben”.
            </p>
          ) : (
            <div className="divide-y divide-white/6">
              {activeReceivables.map((item) => (
                <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#F4F4F6] truncate">{item.partyName}</p>
                    <p className="text-xs text-[#A1A1B5] truncate">
                      {item.concept} · {item.nextPaymentDate ? formatDateMX(item.nextPaymentDate) : 'Sin fecha'}
                      {item.status === 'overdue' && ' · Vencido'}
                    </p>
                  </div>
                  <span className="font-mono text-sm font-semibold text-emerald-400 tabular-nums shrink-0">
                    {formatMXN(item.pendingBalance)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Tasks & Active Goals */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-[#12121A] border border-white/8 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-white">Tareas y misiones pendientes</h3>
              <p className="text-xs text-[#A1A1B5] mt-0.5">
                {pendingTasks.length} pendientes
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('metas')}
              className="text-xs font-medium text-violet-300 hover:text-violet-200 flex items-center gap-1 cursor-pointer"
            >
              Ir a Metas <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {pendingTasks.length === 0 ? (
            <p className="text-sm text-[#71718A] py-4 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              No tienes tareas pendientes ahora mismo.
            </p>
          ) : (
            <div className="divide-y divide-white/6">
              {pendingTasks.slice(0, 5).map((task) => (
                <div key={task.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm text-[#F4F4F6] truncate">{task.title}</p>
                    <p className="text-xs text-[#71718A]">
                      Prioridad {task.priority}{task.dueDate ? ` · ${formatDateMX(task.dueDate)}` : ''}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-violet-300 tabular-nums shrink-0">
                    +{task.xpReward} XP
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-[#12121A] border border-white/8 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-white">Metas activas</h3>
              <p className="text-xs text-[#A1A1B5] mt-0.5">
                {activeGoals.length} en progreso
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('metas')}
              className="text-xs font-medium text-violet-300 hover:text-violet-200 flex items-center gap-1 cursor-pointer"
            >
              Administrar <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {activeGoals.length === 0 ? (
            <p className="text-sm text-[#71718A] py-4">
              Define tu primera meta personal, financiera o laboral para medir tu avance real.
            </p>
          ) : (
            <div className="space-y-4">
              {activeGoals.slice(0, 4).map((g) => {
                const pct = Math.min(100, Math.round((g.currentValue / g.targetValue) * 100));
                return (
                  <div key={g.id}>
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="text-[#F4F4F6] truncate">{g.title}</span>
                      <span className="font-mono text-xs text-violet-300 tabular-nums">{pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/8 overflow-hidden">
                      <div className="h-full rounded-full bg-violet-500" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Secondary shortcuts to Gaming & Nosotros */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('gaming')}
          className="text-left rounded-2xl bg-[#12121A] hover:bg-[#191925] border border-white/8 hover:border-violet-500/40 p-5 flex items-center justify-between transition-colors cursor-pointer"
        >
          <div>
            <p className="text-xs text-violet-300 font-medium">Entretenimiento</p>
            <h4 className="font-display text-lg font-semibold text-white mt-0.5">Zona Gaming</h4>
            <p className="text-xs text-[#A1A1B5] mt-1">Biblioteca, progreso, retos y logros.</p>
          </div>
          <Gamepad2 className="w-8 h-8 text-violet-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('nosotros')}
          className="text-left rounded-2xl bg-[#12121A] hover:bg-[#191925] border border-white/8 hover:border-violet-500/40 p-5 flex items-center justify-between transition-colors cursor-pointer"
        >
          <div>
            <p className="text-xs text-violet-300 font-medium">Espacio privado</p>
            <h4 className="font-display text-lg font-semibold text-white mt-0.5">Nosotros</h4>
            <p className="text-xs text-[#A1A1B5] mt-1">Cartas, sobres interactivos, recuerdos y fotos.</p>
          </div>
          <Heart className="w-8 h-8 text-violet-400 shrink-0" />
        </button>
      </section>
    </div>
  );
};
