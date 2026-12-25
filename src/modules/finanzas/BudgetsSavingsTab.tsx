import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  History,
  PiggyBank,
  Plus,
  Trash2,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { computeFinanceSummary } from '../../lib/financeEngine';
import { formatDateMX, formatMonthLabel, formatMXN, getTodayMX } from '../../lib/format';
import { DEFAULT_EXPENSE_CATEGORIES, SavingsGoalRecord } from '../../lib/types';
import {
  ConfirmDialog,
  EmptyState,
  FieldLabel,
  inputClass,
  selectClass,
  SheetModal,
} from '../../components/ui/Primitives';

export const BudgetsTab: React.FC<{ selectedMonth: string }> = ({ selectedMonth }) => {
  const {
    transactions,
    receivables,
    debts,
    budgets,
    savingsGoals,
    categories,
    saveBudget,
    deleteBudget,
    notify,
  } = useData();

  const [modalOpen, setModalOpen] = useState(false);
  const [cat, setCat] = useState(DEFAULT_EXPENSE_CATEGORIES[0]);
  const [limitAmount, setLimitAmount] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const summary = useMemo(
    () => computeFinanceSummary(transactions, receivables, debts, budgets, savingsGoals, selectedMonth),
    [transactions, receivables, debts, budgets, savingsGoals, selectedMonth]
  );

  const expenseCategories = useMemo(
    () => Array.from(new Set([...DEFAULT_EXPENSE_CATEGORIES, ...categories.filter((c) => c.type === 'expense').map((c) => c.name)])),
    [categories]
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(limitAmount);
    if (!Number.isFinite(num) || num <= 0) {
      notify('warning', 'Ingresa un límite mensual válido.');
      return;
    }
    setBusy(true);
    try {
      await saveBudget(selectedMonth, cat, num);
      setModalOpen(false);
      setLimitAmount('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-[#12121A] border border-white/8 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-lg font-semibold text-white">
            Presupuestos de {formatMonthLabel(selectedMonth)}
          </h3>
          <p className="text-xs text-[#A1A1B5] mt-0.5">
            Alertas automáticas al alcanzar el 75%, 90% y 100% de cada límite.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setCat(expenseCategories[0]);
            setLimitAmount('');
            setModalOpen(true);
          }}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Asignar presupuesto
        </button>
      </div>

      {summary.budgetAlerts.length === 0 ? (
        <EmptyState
          icon={<AlertTriangle className="w-6 h-6" />}
          title="Sin presupuestos definidos este mes"
          description="Asigna un tope mensual por categoría (Alimentación, Transporte, Servicios...) y recibirás alertas claras antes de excederte."
          actionLabel="Crear primer presupuesto"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {summary.budgetAlerts.map(({ budget, spent, remaining, percentage, alertLevel }) => {
            const barColor =
              alertLevel === '100'
                ? 'bg-red-500'
                : alertLevel === '90'
                  ? 'bg-amber-500'
                  : alertLevel === '75'
                    ? 'bg-yellow-400'
                    : 'bg-violet-500';
            const alertLabel =
              alertLevel === '100'
                ? 'Límite alcanzado (100%)'
                : alertLevel === '90'
                  ? 'Alerta alta (90%)'
                  : alertLevel === '75'
                    ? 'Precaución (75%)'
                    : 'Dentro del límite';

            return (
              <div key={budget.id} className="rounded-2xl bg-[#12121A] border border-white/8 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="font-display text-base font-semibold text-white">{budget.category}</h4>
                    <p
                      className={`text-xs mt-0.5 font-medium ${
                        alertLevel === '100'
                          ? 'text-red-400'
                          : alertLevel === '90' || alertLevel === '75'
                            ? 'text-amber-300'
                            : 'text-emerald-400'
                      }`}
                    >
                      {alertLabel} · {percentage}% utilizado
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeleteId(budget.id)}
                    aria-label="Eliminar presupuesto"
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#71718A] hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="mt-4 h-2.5 rounded-full bg-white/8 overflow-hidden">
                  <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${Math.min(100, percentage)}%` }} />
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <p className="text-[#71718A]">Asignado</p>
                    <p className="font-mono font-semibold text-white tabular-nums mt-0.5">{formatMXN(budget.limitAmount)}</p>
                  </div>
                  <div>
                    <p className="text-[#71718A]">Gastado</p>
                    <p className="font-mono font-semibold text-[#D4D4E0] tabular-nums mt-0.5">{formatMXN(spent)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[#71718A]">Disponible</p>
                    <p className={`font-mono font-semibold tabular-nums mt-0.5 ${remaining < 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                      {formatMXN(remaining)}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <SheetModal open={modalOpen} onClose={() => setModalOpen(false)} title="Asignar presupuesto mensual" subtitle={formatMonthLabel(selectedMonth)} maxWidthClass="max-w-md">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <FieldLabel htmlFor="bud-cat">Categoría</FieldLabel>
            <select id="bud-cat" value={cat} onChange={(e) => setCat(e.target.value)} className={selectClass}>
              {expenseCategories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel htmlFor="bud-lim">Límite mensual (MXN)</FieldLabel>
            <input id="bud-lim" type="number" step="0.01" min="1" required value={limitAmount} onChange={(e) => setLimitAmount(e.target.value)} placeholder="3000.00" className={`${inputClass} font-mono`} />
          </div>
          <button type="submit" disabled={busy} className="w-full min-h-[46px] rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white cursor-pointer">
            {busy ? 'Guardando...' : 'Guardar presupuesto'}
          </button>
        </form>
      </SheetModal>

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Eliminar presupuesto"
        description="¿Deseas eliminar este límite mensual? Tus gastos registrados no serán modificados."
        confirmLabel="Eliminar"
        danger
        onCancel={() => setDeleteId(null)}
        onConfirm={async () => {
          if (deleteId) {
            await deleteBudget(deleteId);
            setDeleteId(null);
          }
        }}
      />
    </div>
  );
};

export const SavingsTab: React.FC = () => {
  const {
    savingsGoals,
    savingsContributions,
    addSavingsGoal,
    addSavingsContribution,
    deleteSavingsGoal,
    notify,
  } = useData();

  const [createOpen, setCreateOpen] = useState(false);
  const [contribTarget, setContribTarget] = useState<SavingsGoalRecord | null>(null);
  const [historyTarget, setHistoryTarget] = useState<SavingsGoalRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SavingsGoalRecord | null>(null);
  const [busy, setBusy] = useState(false);

  // Create form
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [notes, setNotes] = useState('');

  // Contribution form
  const [cKind, setCKind] = useState<'deposit' | 'withdraw'>('deposit');
  const [cAmount, setCAmount] = useState('');
  const [cDate, setCDate] = useState(getTodayMX());
  const [cNote, setCNote] = useState('');
  const [affectCash, setAffectCash] = useState(true);

  const totalSaved = useMemo(
    () => savingsGoals.reduce((acc, g) => acc + g.savedAmount, 0),
    [savingsGoals]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(targetAmount);
    if (!name.trim() || !Number.isFinite(num) || num <= 0) {
      notify('warning', 'Completa el nombre y objetivo en MXN.');
      return;
    }
    setBusy(true);
    try {
      await addSavingsGoal({
        name: name.trim(),
        targetAmount: num,
        targetDate: targetDate || undefined,
        notes: notes.trim() || undefined,
      });
      setName('');
      setTargetAmount('');
      setTargetDate('');
      setNotes('');
      setCreateOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const handleContrib = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contribTarget) return;
    const num = parseFloat(cAmount);
    if (!Number.isFinite(num) || num <= 0) {
      notify('warning', 'Ingresa una cantidad válida mayor a $0.');
      return;
    }
    setBusy(true);
    try {
      await addSavingsContribution(contribTarget, num, cKind, cDate, cNote, affectCash);
      setContribTarget(null);
      setCAmount('');
      setCNote('');
    } finally {
      setBusy(false);
    }
  };

  const history = useMemo(
    () =>
      historyTarget
        ? savingsContributions
            .filter((c) => c.goalId === historyTarget.id)
            .sort((a, b) => b.date.localeCompare(a.date))
        : [],
    [historyTarget, savingsContributions]
  );

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-[#12121A] border border-white/8 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#A1A1B5]">Total acumulado en metas de ahorro</p>
          <p className="mt-1 font-mono text-2xl sm:text-3xl font-bold text-white tabular-nums">{formatMXN(totalSaved)}</p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Nueva meta de ahorro
        </button>
      </div>

      {savingsGoals.length === 0 ? (
        <EmptyState
          icon={<PiggyBank className="w-6 h-6" />}
          title="Empieza tu primera meta de ahorro"
          description="Fondo de emergencia, viaje, equipo o cualquier objetivo. Registra aportaciones y sigue tu avance real."
          actionLabel="Crear meta de ahorro"
          onAction={() => setCreateOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {savingsGoals.map((g) => {
            const pct = Math.min(100, Math.round((g.savedAmount / g.targetAmount) * 100));
            return (
              <div key={g.id} className="rounded-2xl bg-[#12121A] border border-white/8 p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#A1A1B5]">
                        {g.status === 'completed' ? 'Meta alcanzada' : 'En progreso'}
                        {g.targetDate ? ` · Fecha meta: ${formatDateMX(g.targetDate)}` : ''}
                      </p>
                      <h4 className="mt-1 font-display text-lg font-semibold text-white">{g.name}</h4>
                    </div>
                    <span className="font-mono text-sm font-bold text-violet-300 tabular-nums">{pct}%</span>
                  </div>
                  <div className="mt-3 h-2.5 rounded-full bg-white/8 overflow-hidden">
                    <div className="h-full rounded-full bg-violet-500 transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-2 font-mono text-xs text-[#D4D4E0] tabular-nums">
                    {formatMXN(g.savedAmount)} / {formatMXN(g.targetAmount)}
                  </p>
                  {g.notes && <p className="mt-1.5 text-xs text-[#71718A]">{g.notes}</p>}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/6">
                  <button
                    type="button"
                    onClick={() => {
                      setContribTarget(g);
                      setCKind('deposit');
                      setCAmount('');
                      setCDate(getTodayMX());
                      setAffectCash(true);
                    }}
                    className="min-h-[40px] px-3.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white cursor-pointer"
                  >
                    Aportar / Retirar
                  </button>
                  <button
                    type="button"
                    onClick={() => setHistoryTarget(g)}
                    className="min-h-[40px] px-3 rounded-xl bg-white/6 hover:bg-white/10 text-xs font-medium text-[#E4E4EC] flex items-center gap-1.5 cursor-pointer"
                  >
                    <History className="w-3.5 h-3.5" />
                    Historial
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(g)}
                    aria-label="Eliminar meta"
                    className="ml-auto min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#71718A] hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <SheetModal open={createOpen} onClose={() => setCreateOpen(false)} title="Nueva meta de ahorro" maxWidthClass="max-w-md">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <FieldLabel htmlFor="sg-name">Nombre</FieldLabel>
            <input id="sg-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej. Fondo de emergencia" className={inputClass} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="sg-target">Objetivo (MXN)</FieldLabel>
              <input id="sg-target" type="number" step="0.01" min="1" required value={targetAmount} onChange={(e) => setTargetAmount(e.target.value)} placeholder="15000.00" className={`${inputClass} font-mono`} />
            </div>
            <div>
              <FieldLabel htmlFor="sg-date" optional>Fecha objetivo</FieldLabel>
              <input id="sg-date" type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className={inputClass} />
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="sg-notes" optional>Notas</FieldLabel>
            <textarea id="sg-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className={inputClass} />
          </div>
          <button type="submit" disabled={busy} className="w-full min-h-[46px] rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white cursor-pointer">
            Crear meta
          </button>
        </form>
      </SheetModal>

      <SheetModal open={Boolean(contribTarget)} onClose={() => setContribTarget(null)} title={contribTarget?.name || 'Aportación'} maxWidthClass="max-w-md">
        <form onSubmit={handleContrib} className="space-y-4">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#09090D]">
            <button type="button" onClick={() => setCKind('deposit')} className={`min-h-[38px] rounded-lg text-xs font-semibold cursor-pointer ${cKind === 'deposit' ? 'bg-emerald-600 text-white' : 'text-[#A1A1B5]'}`}>
              Aportar
            </button>
            <button type="button" onClick={() => setCKind('withdraw')} className={`min-h-[38px] rounded-lg text-xs font-semibold cursor-pointer ${cKind === 'withdraw' ? 'bg-amber-600 text-white' : 'text-[#A1A1B5]'}`}>
              Retirar
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="sc-amt">Cantidad (MXN)</FieldLabel>
              <input id="sc-amt" type="number" step="0.01" min="0.01" required value={cAmount} onChange={(e) => setCAmount(e.target.value)} className={`${inputClass} font-mono`} />
            </div>
            <div>
              <FieldLabel htmlFor="sc-date">Fecha</FieldLabel>
              <input id="sc-date" type="date" required value={cDate} onChange={(e) => setCDate(e.target.value)} className={inputClass} />
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="sc-note" optional>Nota</FieldLabel>
            <input id="sc-note" value={cNote} onChange={(e) => setCNote(e.target.value)} placeholder="Ej. Ahorro de quincena" className={inputClass} />
          </div>
          <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#0D0D14] border border-white/8 cursor-pointer">
            <input type="checkbox" checked={affectCash} onChange={(e) => setAffectCash(e.target.checked)} className="mt-0.5 w-4 h-4 accent-violet-600" />
            <span className="text-xs text-[#D4D4E0] leading-relaxed">
              Transferir desde/hacia mi efectivo disponible (no se cuenta como gasto ni ingreso ordinario).
            </span>
          </label>
          <button type="submit" disabled={busy} className="w-full min-h-[46px] rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white cursor-pointer">
            {busy ? 'Guardando...' : 'Confirmar movimiento'}
          </button>
        </form>
      </SheetModal>

      <SheetModal open={Boolean(historyTarget)} onClose={() => setHistoryTarget(null)} title="Historial de ahorro" subtitle={historyTarget?.name} maxWidthClass="max-w-md">
        {history.length === 0 ? (
          <p className="text-sm text-[#A1A1B5] py-4">Sin movimientos en esta meta.</p>
        ) : (
          <div className="divide-y divide-white/8">
            {history.map((c) => (
              <div key={c.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm text-white">{c.kind === 'deposit' ? 'Aportación' : 'Retiro'} · {formatDateMX(c.date)}</p>
                  {c.note && <p className="text-xs text-[#A1A1B5]">{c.note}</p>}
                </div>
                <span className={`font-mono text-sm font-semibold tabular-nums ${c.kind === 'deposit' ? 'text-emerald-400' : 'text-amber-300'}`}>
                  {c.kind === 'deposit' ? '+' : '-'}{formatMXN(c.amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </SheetModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Eliminar meta de ahorro"
        description={`¿Eliminar "${deleteTarget?.name}"?`}
        confirmLabel="Eliminar"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteSavingsGoal(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
};
