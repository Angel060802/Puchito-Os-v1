import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { formatDateMX, formatMXN, getTodayMX } from '../../lib/format';
import {
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
  PAYMENT_METHODS,
  TRANSACTION_KIND_LABELS,
  TransactionKind,
  TransactionRecord,
} from '../../lib/types';
import {
  ConfirmDialog,
  EmptyState,
  FieldLabel,
  inputClass,
  selectClass,
  SheetModal,
} from '../../components/ui/Primitives';

export const MovimientosTab: React.FC<{ selectedMonth: string }> = ({ selectedMonth }) => {
  const {
    transactions,
    categories,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addCustomCategory,
    notify,
  } = useData();

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense' | 'other'>('all');
  const [onlySelectedMonth, setOnlySelectedMonth] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TransactionRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TransactionRecord | null>(null);
  const [newCatOpen, setNewCatOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatType, setNewCatType] = useState<'income' | 'expense'>('expense');
  const [busy, setBusy] = useState(false);

  // Form state
  const [kind, setKind] = useState<TransactionKind>('expense');
  const [amount, setAmount] = useState('');
  const [adjustSign, setAdjustSign] = useState<'+' | '-'>('+');
  const [category, setCategory] = useState(DEFAULT_EXPENSE_CATEGORIES[0]);
  const [date, setDate] = useState(getTodayMX());
  const [method, setMethod] = useState(PAYMENT_METHODS[0]);
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');

  const incomeCategories = useMemo(
    () => Array.from(new Set([...DEFAULT_INCOME_CATEGORIES, ...categories.filter((c) => c.type === 'income').map((c) => c.name)])),
    [categories]
  );
  const expenseCategories = useMemo(
    () => Array.from(new Set([...DEFAULT_EXPENSE_CATEGORIES, ...categories.filter((c) => c.type === 'expense').map((c) => c.name)])),
    [categories]
  );

  const allCategoryNames = useMemo(
    () => Array.from(new Set([...incomeCategories, ...expenseCategories, ...transactions.map((t) => t.category)])),
    [incomeCategories, expenseCategories, transactions]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...transactions]
      .filter((t) => (onlySelectedMonth ? t.date.startsWith(selectedMonth) : true))
      .filter((t) => (catFilter === 'all' ? true : t.category === catFilter))
      .filter((t) => {
        if (typeFilter === 'all') return true;
        if (typeFilter === 'income') return t.kind === 'income';
        if (typeFilter === 'expense') return t.kind === 'expense';
        return t.kind !== 'income' && t.kind !== 'expense';
      })
      .filter((t) => {
        if (!q) return true;
        return (
          t.description.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          (t.notes || '').toLowerCase().includes(q) ||
          t.method.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (b.date.localeCompare(a.date)));
  }, [transactions, onlySelectedMonth, selectedMonth, catFilter, typeFilter, search]);

  const openCreate = (initialKind: TransactionKind) => {
    setEditing(null);
    setKind(initialKind);
    setAmount('');
    setAdjustSign('+');
    setCategory(initialKind === 'income' ? incomeCategories[0] : initialKind === 'adjustment' ? 'Ajuste' : expenseCategories[0]);
    setDate(getTodayMX());
    setMethod(PAYMENT_METHODS[0]);
    setDescription('');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (tx: TransactionRecord) => {
    setEditing(tx);
    setKind(tx.kind);
    setAmount(String(Math.abs(tx.amount)));
    setAdjustSign(tx.cashDelta < 0 ? '-' : '+');
    setCategory(tx.category);
    setDate(tx.date);
    setMethod(tx.method);
    setDescription(tx.description);
    setNotes(tx.notes || '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!Number.isFinite(num) || num <= 0) {
      notify('warning', 'Ingresa una cantidad válida mayor a $0.');
      return;
    }
    if (!description.trim()) {
      notify('warning', 'Agrega una descripción breve.');
      return;
    }
    setBusy(true);
    try {
      const cashDelta =
        kind === 'adjustment' ? (adjustSign === '-' ? -num : num) : undefined;
      const payload = {
        kind,
        amount: num,
        cashDelta,
        category: kind === 'adjustment' ? 'Ajuste de efectivo' : category,
        date,
        method,
        description: description.trim(),
        notes: notes.trim() || undefined,
      };
      if (editing) {
        await updateTransaction(editing.id, payload);
      } else {
        await addTransaction(payload);
      }
      setModalOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setBusy(true);
    try {
      await addCustomCategory(newCatName.trim(), newCatType);
      setNewCatName('');
      setNewCatOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const availableCatsForForm =
    kind === 'income' ? incomeCategories : kind === 'expense' ? expenseCategories : ['Ajuste de efectivo'];

  return (
    <div className="space-y-5">
      {/* Action Row */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => openCreate('income')}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white flex items-center gap-2 transition-colors cursor-pointer"
        >
          <ArrowDownLeft className="w-4 h-4" />
          Nuevo ingreso
        </button>
        <button
          type="button"
          onClick={() => openCreate('expense')}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white flex items-center gap-2 transition-colors cursor-pointer"
        >
          <ArrowUpRight className="w-4 h-4" />
          Nuevo gasto
        </button>
        <button
          type="button"
          onClick={() => openCreate('adjustment')}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-white/8 hover:bg-white/12 text-sm font-medium text-[#E4E4EC] flex items-center gap-2 transition-colors cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4 text-violet-300" />
          Ajuste de efectivo
        </button>
        <button
          type="button"
          onClick={() => setNewCatOpen(true)}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-white/6 hover:bg-white/10 text-sm font-medium text-[#A1A1B5] hover:text-white flex items-center gap-2 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Categoría
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 rounded-2xl bg-[#12121A] border border-white/8 p-3.5">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-[#71718A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar concepto, nota o método..."
            className={`${inputClass} pl-10`}
          />
        </div>
        <div className="md:col-span-3">
          <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className={selectClass}>
            <option value="all">Todas las categorías</option>
            {allCategoryNames.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)} className={selectClass}>
            <option value="all">Todos</option>
            <option value="income">Ingresos</option>
            <option value="expense">Gastos</option>
            <option value="other">Préstamos / Abonos</option>
          </select>
        </div>
        <div className="md:col-span-2 flex items-center">
          <button
            type="button"
            onClick={() => setOnlySelectedMonth((v) => !v)}
            className={`w-full min-h-[44px] px-3 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
              onlySelectedMonth
                ? 'bg-violet-500/15 border-violet-500/40 text-violet-200'
                : 'bg-[#0D0D14] border-white/10 text-[#A1A1B5]'
            }`}
          >
            {onlySelectedMonth ? 'Solo este mes' : 'Todo historial'}
          </button>
        </div>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<ArrowDownLeft className="w-6 h-6" />}
          title="Sin movimientos en esta vista"
          description="Registra tus ingresos, gastos o ajustes de efectivo para que tu saldo disponible y tus gráficas se calculen en tiempo real."
          actionLabel="Registrar primer movimiento"
          onAction={() => openCreate('income')}
        />
      ) : (
        <div className="rounded-2xl bg-[#12121A] border border-white/8 divide-y divide-white/6 overflow-hidden">
          {filtered.map((tx) => {
            const isPositive = tx.cashDelta >= 0;
            const isLinked = Boolean(tx.linkedEntityId);
            return (
              <div
                key={tx.id}
                className="px-4 py-3.5 sm:px-5 flex items-center justify-between gap-4 hover:bg-white/[0.02] transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-[#F4F4F6] truncate">{tx.description}</p>
                  </div>
                  <p className="mt-0.5 text-xs text-[#A1A1B5] truncate">
                    {TRANSACTION_KIND_LABELS[tx.kind]} · {tx.category} · {tx.method} · {formatDateMX(tx.date)}
                  </p>
                  {tx.notes && <p className="mt-1 text-xs text-[#71718A] truncate">{tx.notes}</p>}
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={`font-mono text-sm sm:text-base font-semibold tabular-nums ${
                      isPositive ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {isPositive ? '+' : '-'}{formatMXN(Math.abs(tx.cashDelta))}
                  </span>
                  {!isLinked && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(tx)}
                        aria-label="Editar movimiento"
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#A1A1B5] hover:text-white hover:bg-white/8 cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(tx)}
                        aria-label="Eliminar movimiento"
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#A1A1B5] hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Create/Edit Transaction */}
      <SheetModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editing
            ? 'Editar movimiento'
            : kind === 'income'
              ? 'Nuevo ingreso'
              : kind === 'adjustment'
                ? 'Ajuste de efectivo'
                : 'Nuevo gasto'
        }
        subtitle={
          kind === 'adjustment'
            ? 'Todo ajuste manual deja registro permanente en tu historial.'
            : 'Se guarda automáticamente y actualiza tu efectivo disponible.'
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          {!editing && (
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#09090D] border border-white/6">
              {(['income', 'expense', 'adjustment'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setKind(k);
                    if (k === 'income') setCategory(incomeCategories[0]);
                    if (k === 'expense') setCategory(expenseCategories[0]);
                  }}
                  className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    kind === k ? 'bg-violet-600 text-white' : 'text-[#A1A1B5] hover:text-white'
                  }`}
                >
                  {k === 'income' ? 'Ingreso' : k === 'expense' ? 'Gasto' : 'Ajuste'}
                </button>
              ))}
            </div>
          )}

          {kind === 'adjustment' && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setAdjustSign('+')}
                className={`min-h-[42px] rounded-xl text-xs font-semibold border cursor-pointer ${
                  adjustSign === '+' ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300' : 'bg-[#0D0D14] border-white/10 text-[#A1A1B5]'
                }`}
              >
                Sumar al efectivo (+)
              </button>
              <button
                type="button"
                onClick={() => setAdjustSign('-')}
                className={`min-h-[42px] rounded-xl text-xs font-semibold border cursor-pointer ${
                  adjustSign === '-' ? 'bg-red-500/15 border-red-500/40 text-red-300' : 'bg-[#0D0D14] border-white/10 text-[#A1A1B5]'
                }`}
              >
                Restar al efectivo (-)
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <FieldLabel htmlFor="tx-amount">Cantidad (MXN)</FieldLabel>
              <input
                id="tx-amount"
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <FieldLabel htmlFor="tx-date">Fecha</FieldLabel>
              <input
                id="tx-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <FieldLabel htmlFor="tx-cat">Categoría</FieldLabel>
              <select
                id="tx-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={selectClass}
              >
                {availableCatsForForm.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel htmlFor="tx-method">Método de pago</FieldLabel>
              <select
                id="tx-method"
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className={selectClass}
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <FieldLabel htmlFor="tx-desc">
              {kind === 'adjustment' ? 'Motivo del ajuste' : 'Descripción'}
            </FieldLabel>
            <input
              id="tx-desc"
              type="text"
              required
              maxLength={200}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={kind === 'adjustment' ? 'Ej. Saldo inicial en cartera' : 'Ej. Despensa semanal'}
              className={inputClass}
            />
          </div>

          <div>
            <FieldLabel htmlFor="tx-notes" optional>Notas</FieldLabel>
            <textarea
              id="tx-notes"
              rows={2}
              maxLength={600}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Detalles adicionales..."
              className={inputClass}
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[48px] rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white cursor-pointer disabled:opacity-50"
          >
            {busy ? 'Guardando...' : editing ? 'Guardar cambios' : 'Registrar movimiento'}
          </button>
        </form>
      </SheetModal>

      {/* Modal: New Custom Category */}
      <SheetModal open={newCatOpen} onClose={() => setNewCatOpen(false)} title="Nueva categoría personalizada" maxWidthClass="max-w-md">
        <form onSubmit={handleAddCategory} className="space-y-4">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#09090D]">
            <button
              type="button"
              onClick={() => setNewCatType('expense')}
              className={`min-h-[38px] rounded-lg text-xs font-semibold cursor-pointer ${newCatType === 'expense' ? 'bg-violet-600 text-white' : 'text-[#A1A1B5]'}`}
            >
              Gasto
            </button>
            <button
              type="button"
              onClick={() => setNewCatType('income')}
              className={`min-h-[38px] rounded-lg text-xs font-semibold cursor-pointer ${newCatType === 'income' ? 'bg-emerald-600 text-white' : 'text-[#A1A1B5]'}`}
            >
              Ingreso
            </button>
          </div>
          <div>
            <FieldLabel htmlFor="cat-name">Nombre de la categoría</FieldLabel>
            <input
              id="cat-name"
              type="text"
              required
              maxLength={80}
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="Ej. Gasolina, Freelance, Mascotas..."
              className={inputClass}
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[46px] rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white cursor-pointer"
          >
            Crear categoría
          </button>
        </form>
      </SheetModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Eliminar movimiento"
        description={`¿Seguro que deseas eliminar "${deleteTarget?.description}" por ${formatMXN(Math.abs(deleteTarget?.cashDelta ?? 0))}? El saldo disponible se recalculará automáticamente.`}
        confirmLabel="Eliminar"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteTransaction(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
};
