import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  History,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { daysUntil, formatDateMX, formatMXN, getTodayMX } from '../../lib/format';
import {
  DEBT_TYPES,
  DebtRecord,
  PAYMENT_FREQUENCIES,
  PAYMENT_METHODS,
  RECEIVABLE_TYPES,
  ReceivableRecord,
} from '../../lib/types';
import {
  ConfirmDialog,
  EmptyState,
  FieldLabel,
  inputClass,
  selectClass,
  SheetModal,
} from '../../components/ui/Primitives';

interface Props {
  mode: 'receivables' | 'debts';
}

export const DebtsReceivablesTab: React.FC<Props> = ({ mode }) => {
  const isRec = mode === 'receivables';
  const {
    receivables,
    receivablePayments,
    addReceivable,
    addReceivablePayment,
    settleReceivable,
    deleteReceivable,
    debts,
    debtPayments,
    addDebt,
    addDebtPayment,
    settleDebt,
    deleteDebt,
    notify,
  } = useData();

  const [filter, setFilter] = useState<'active' | 'settled' | 'all'>('active');
  const [createOpen, setCreateOpen] = useState(false);
  const [payTarget, setPayTarget] = useState<ReceivableRecord | DebtRecord | null>(null);
  const [historyTarget, setHistoryTarget] = useState<ReceivableRecord | DebtRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ReceivableRecord | DebtRecord | null>(null);
  const [busy, setBusy] = useState(false);

  // Create form
  const [partyName, setPartyName] = useState('');
  const [concept, setConcept] = useState('');
  const [typeLabel, setTypeLabel] = useState(isRec ? RECEIVABLE_TYPES[0] : DEBT_TYPES[0]);
  const [totalAmount, setTotalAmount] = useState('');
  const [initialAmount, setInitialAmount] = useState('');
  const [interestRate, setInterestRate] = useState('');
  const [startDate, setStartDate] = useState(getTodayMX());
  const [nextPaymentDate, setNextPaymentDate] = useState('');
  const [frequency, setFrequency] = useState(PAYMENT_FREQUENCIES[2]);
  const [installmentsCount, setInstallmentsCount] = useState('');
  const [affectCashNow, setAffectCashNow] = useState(false);
  const [method, setMethod] = useState(PAYMENT_METHODS[0]);
  const [notes, setNotes] = useState('');

  // Payment form
  const [payAmount, setPayAmount] = useState('');
  const [payDate, setPayDate] = useState(getTodayMX());
  const [payMethod, setPayMethod] = useState(PAYMENT_METHODS[0]);
  const [payNote, setPayNote] = useState('');

  const items = isRec ? receivables : debts;
  const totalPending = useMemo(
    () => items.filter((i) => i.status === 'active').reduce((s, i) => s + i.pendingBalance, 0),
    [items]
  );

  const visible = useMemo(() => {
    return items
      .filter((i) => (filter === 'all' ? true : i.status === filter))
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === 'active' ? -1 : 1;
        return (daysUntil(a.nextPaymentDate) ?? 9999) - (daysUntil(b.nextPaymentDate) ?? 9999);
      });
  }, [items, filter]);

  const openCreate = () => {
    setPartyName('');
    setConcept('');
    setTypeLabel(isRec ? RECEIVABLE_TYPES[0] : DEBT_TYPES[0]);
    setTotalAmount('');
    setInitialAmount('');
    setInterestRate('');
    setStartDate(getTodayMX());
    setNextPaymentDate('');
    setFrequency(PAYMENT_FREQUENCIES[2]);
    setInstallmentsCount('');
    setAffectCashNow(false);
    setMethod(PAYMENT_METHODS[0]);
    setNotes('');
    setCreateOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const total = parseFloat(totalAmount);
    const initial = initialAmount ? parseFloat(initialAmount) : 0;
    if (!Number.isFinite(total) || total <= 0) {
      notify('warning', 'Ingresa una cantidad total válida.');
      return;
    }
    if (!partyName.trim() || !concept.trim()) {
      notify('warning', 'Completa el nombre y el concepto.');
      return;
    }
    setBusy(true);
    try {
      if (isRec) {
        await addReceivable(
          {
            personName: partyName.trim(),
            concept: concept.trim(),
            agreementType: typeLabel,
            totalAmount: total,
            initialDeposit: Number.isFinite(initial) ? initial : 0,
            startDate,
            nextPaymentDate: nextPaymentDate || undefined,
            frequency,
            installmentsCount: installmentsCount ? parseInt(installmentsCount, 10) : 0,
            notes: notes.trim() || undefined,
          },
          affectCashNow,
          method
        );
      } else {
        await addDebt(
          {
            creditorName: partyName.trim(),
            concept: concept.trim(),
            debtType: typeLabel,
            totalAmount: total,
            initialPaid: Number.isFinite(initial) ? initial : 0,
            interestRate: interestRate ? parseFloat(interestRate) : 0,
            startDate,
            nextPaymentDate: nextPaymentDate || undefined,
            frequency,
            installmentsCount: installmentsCount ? parseInt(installmentsCount, 10) : 0,
            notes: notes.trim() || undefined,
          },
          affectCashNow,
          method
        );
      }
      setCreateOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;
    const amt = parseFloat(payAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      notify('warning', 'Ingresa un abono válido mayor a $0.');
      return;
    }
    setBusy(true);
    try {
      if (isRec) {
        await addReceivablePayment(payTarget as ReceivableRecord, amt, payDate, payMethod, payNote);
      } else {
        await addDebtPayment(payTarget as DebtRecord, amt, payDate, payMethod, payNote);
      }
      setPayTarget(null);
      setPayAmount('');
      setPayNote('');
    } finally {
      setBusy(false);
    }
  };

  const selectedHistory = useMemo(() => {
    if (!historyTarget) return [];
    if (isRec) {
      return receivablePayments
        .filter((p) => p.receivableId === historyTarget.id)
        .sort((a, b) => b.date.localeCompare(a.date));
    }
    return debtPayments
      .filter((p) => p.debtId === historyTarget.id)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [historyTarget, isRec, receivablePayments, debtPayments]);

  return (
    <div className="space-y-5">
      {/* Header summary */}
      <div className="rounded-2xl bg-[#12121A] border border-white/8 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#A1A1B5]">
            {isRec
              ? 'Total que te deben (no forma parte de tu efectivo disponible)'
              : 'Total pendiente por pagar'}
          </p>
          <p className={`mt-1 font-mono text-2xl sm:text-3xl font-bold tabular-nums ${isRec ? 'text-emerald-400' : 'text-red-400'}`}>
            {formatMXN(totalPending)}
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {isRec ? 'Nuevo acuerdo' : 'Nueva obligación'}
        </button>
      </div>

      {/* Filter tabs */}
      <div className="inline-flex p-1 rounded-xl bg-[#12121A] border border-white/8">
        {(['active', 'settled', 'all'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              filter === f ? 'bg-violet-600 text-white' : 'text-[#A1A1B5] hover:text-white'
            }`}
          >
            {f === 'active' ? 'Pendientes' : f === 'settled' ? 'Liquidados' : 'Todos'}
          </button>
        ))}
      </div>

      {/* Cards */}
      {visible.length === 0 ? (
        <EmptyState
          icon={<Users className="w-6 h-6" />}
          title={isRec ? 'Sin cuentas por cobrar aquí' : 'Sin deudas registradas aquí'}
          description={
            isRec
              ? 'Registra préstamos personales, ventas de teléfono, automóvil o compras compartidas para llevar control exacto de abonos.'
              : 'Registra préstamos, tarjetas o compras a plazos. Cada abono reducirá tu saldo y tu efectivo una sola vez.'
          }
          actionLabel={isRec ? 'Agregar primer acuerdo' : 'Agregar primera obligación'}
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visible.map((item) => {
            const name = isRec ? (item as ReceivableRecord).personName : (item as DebtRecord).creditorName;
            const kindText = isRec ? (item as ReceivableRecord).agreementType : (item as DebtRecord).debtType;
            const pct = item.totalAmount > 0 ? Math.min(100, Math.round((item.paidAmount / item.totalAmount) * 100)) : 0;
            const dLeft = daysUntil(item.nextPaymentDate);
            const isOverdue = item.status === 'active' && dLeft !== null && dLeft < 0;
            const isSoon = item.status === 'active' && dLeft !== null && dLeft >= 0 && dLeft <= 7;

            return (
              <div
                key={item.id}
                className="rounded-2xl bg-[#12121A] border border-white/8 p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-[#A1A1B5]">
                        {kindText || 'Acuerdo'}
                        {isOverdue && <span className="text-red-400 font-medium"> · Vencido</span>}
                        {isSoon && <span className="text-amber-400 font-medium"> · Próximo ({dLeft}d)</span>}
                        {item.status === 'settled' && <span className="text-emerald-400 font-medium"> · Liquidado</span>}
                      </p>
                      <h4 className="mt-1 font-display text-lg font-semibold text-white truncate">{name}</h4>
                      <p className="text-sm text-[#D4D4E0] truncate">{item.concept}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[11px] text-[#71718A]">Saldo pendiente</p>
                      <p className={`font-mono text-lg font-bold tabular-nums ${isRec ? 'text-emerald-400' : 'text-red-400'}`}>
                        {formatMXN(item.pendingBalance)}
                      </p>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="mt-4">
                    <div className="flex justify-between text-xs text-[#A1A1B5] mb-1.5 font-mono tabular-nums">
                      <span>Pagado: {formatMXN(item.paidAmount)}</span>
                      <span>Total: {formatMXN(item.totalAmount)} ({pct}%)</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/8 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${isRec ? 'bg-emerald-500' : 'bg-violet-500'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-[#71718A]">
                    Inicio: {formatDateMX(item.startDate)}
                    {item.nextPaymentDate ? ` · Próximo pago: ${formatDateMX(item.nextPaymentDate)}` : ''}
                    {item.frequency ? ` · ${item.frequency}` : ''}
                  </p>
                  {item.notes && <p className="mt-1.5 text-xs text-[#A1A1B5] line-clamp-2">{item.notes}</p>}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/6">
                  {item.status === 'active' && (
                    <button
                      type="button"
                      onClick={() => {
                        setPayTarget(item);
                        setPayAmount('');
                        setPayDate(getTodayMX());
                        setPayNote('');
                      }}
                      className="min-h-[40px] px-3.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white cursor-pointer"
                    >
                      Registrar abono
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setHistoryTarget(item)}
                    className="min-h-[40px] px-3 rounded-xl bg-white/6 hover:bg-white/10 text-xs font-medium text-[#E4E4EC] flex items-center gap-1.5 cursor-pointer"
                  >
                    <History className="w-3.5 h-3.5" />
                    Historial
                  </button>
                  {item.status === 'active' && (
                    <button
                      type="button"
                      onClick={() => (isRec ? settleReceivable(item as ReceivableRecord) : settleDebt(item as DebtRecord))}
                      className="min-h-[40px] px-3 rounded-xl bg-white/6 hover:bg-emerald-500/15 text-xs font-medium text-emerald-300 flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Liquidar
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    aria-label="Eliminar registro"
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

      {/* Modal: Create Agreement / Debt */}
      <SheetModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={isRec ? 'Nuevo acuerdo “Me deben”' : 'Nueva obligación “Yo debo”'}
        subtitle={
          isRec
            ? 'Los abonos futuros aumentarán tu efectivo automáticamente.'
            : 'Los préstamos recibidos nunca se cuentan como ingreso ordinario.'
        }
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <FieldLabel htmlFor="dr-name">{isRec ? 'Persona' : 'Acreedor'}</FieldLabel>
              <input id="dr-name" required value={partyName} onChange={(e) => setPartyName(e.target.value)} placeholder={isRec ? 'Nombre de quien te debe' : 'Banco, familiar o tienda'} className={inputClass} />
            </div>
            <div>
              <FieldLabel htmlFor="dr-type">Tipo</FieldLabel>
              <select id="dr-type" value={typeLabel} onChange={(e) => setTypeLabel(e.target.value)} className={selectClass}>
                {(isRec ? RECEIVABLE_TYPES : DEBT_TYPES).map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <FieldLabel htmlFor="dr-concept">Concepto</FieldLabel>
            <input id="dr-concept" required value={concept} onChange={(e) => setConcept(e.target.value)} placeholder="Ej. Venta de iPhone, préstamo personal..." className={inputClass} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <FieldLabel htmlFor="dr-total">Cantidad total (MXN)</FieldLabel>
              <input id="dr-total" type="number" step="0.01" min="1" required value={totalAmount} onChange={(e) => setTotalAmount(e.target.value)} placeholder="0.00" className={`${inputClass} font-mono`} />
            </div>
            <div>
              <FieldLabel htmlFor="dr-init" optional>{isRec ? 'Anticipo recibido' : 'Pagos previos / anticipo'}</FieldLabel>
              <input id="dr-init" type="number" step="0.01" min="0" value={initialAmount} onChange={(e) => setInitialAmount(e.target.value)} placeholder="0.00" className={`${inputClass} font-mono`} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <FieldLabel htmlFor="dr-start">Fecha de inicio</FieldLabel>
              <input id="dr-start" type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} className={inputClass} />
            </div>
            <div>
              <FieldLabel htmlFor="dr-next" optional>Próximo pago</FieldLabel>
              <input id="dr-next" type="date" value={nextPaymentDate} onChange={(e) => setNextPaymentDate(e.target.value)} className={inputClass} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <FieldLabel htmlFor="dr-freq" optional>Frecuencia</FieldLabel>
              <select id="dr-freq" value={frequency} onChange={(e) => setFrequency(e.target.value)} className={selectClass}>
                {PAYMENT_FREQUENCIES.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel htmlFor="dr-inst" optional>Núm. de pagos</FieldLabel>
              <input id="dr-inst" type="number" min="0" value={installmentsCount} onChange={(e) => setInstallmentsCount(e.target.value)} placeholder="0" className={`${inputClass} font-mono`} />
            </div>
            {!isRec && (
              <div>
                <FieldLabel htmlFor="dr-int" optional>Interés (%)</FieldLabel>
                <input id="dr-int" type="number" step="0.01" min="0" value={interestRate} onChange={(e) => setInterestRate(e.target.value)} placeholder="0" className={`${inputClass} font-mono`} />
              </div>
            )}
          </div>

          <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#0D0D14] border border-white/8 cursor-pointer">
            <input
              type="checkbox"
              checked={affectCashNow}
              onChange={(e) => setAffectCashNow(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-violet-600"
            />
            <span className="text-xs text-[#D4D4E0] leading-relaxed">
              {isRec
                ? 'Este dinero salió de mi efectivo ahora mismo (registrar como préstamo otorgado, sin contarlo como gasto).'
                : 'Recibí este dinero en mi efectivo ahora mismo (registrar como préstamo recibido, sin contarlo como ingreso).'}
            </span>
          </label>

          {(affectCashNow || (parseFloat(initialAmount) > 0 && isRec)) && (
            <div>
              <FieldLabel htmlFor="dr-method">Método de pago</FieldLabel>
              <select id="dr-method" value={method} onChange={(e) => setMethod(e.target.value)} className={selectClass}>
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <FieldLabel htmlFor="dr-notes" optional>Notas</FieldLabel>
            <textarea id="dr-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Acuerdos, condiciones..." className={inputClass} />
          </div>

          <button type="submit" disabled={busy} className="w-full min-h-[48px] rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white cursor-pointer disabled:opacity-50">
            {busy ? 'Guardando...' : isRec ? 'Guardar acuerdo' : 'Guardar obligación'}
          </button>
        </form>
      </SheetModal>

      {/* Modal: Add Payment */}
      <SheetModal
        open={Boolean(payTarget)}
        onClose={() => setPayTarget(null)}
        title={isRec ? 'Registrar abono recibido' : 'Registrar pago a deuda'}
        subtitle={
          payTarget
            ? `Saldo pendiente actual: ${formatMXN(payTarget.pendingBalance)}`
            : undefined
        }
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handlePayment} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="pay-amt">Cantidad (MXN)</FieldLabel>
              <input
                id="pay-amt"
                type="number"
                step="0.01"
                min="0.01"
                max={payTarget?.pendingBalance}
                required
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                placeholder="0.00"
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <FieldLabel htmlFor="pay-date">Fecha</FieldLabel>
              <input id="pay-date" type="date" required value={payDate} onChange={(e) => setPayDate(e.target.value)} className={inputClass} />
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="pay-method">Método</FieldLabel>
            <select id="pay-method" value={payMethod} onChange={(e) => setPayMethod(e.target.value)} className={selectClass}>
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel htmlFor="pay-note" optional>Nota</FieldLabel>
            <input id="pay-note" value={payNote} onChange={(e) => setPayNote(e.target.value)} placeholder="Ej. Transferencia quincenal" className={inputClass} />
          </div>
          <p className="text-xs text-[#A1A1B5]">
            {isRec
              ? 'Este abono aumentará tu efectivo disponible y reducirá la cuenta por cobrar una sola vez.'
              : 'Este pago disminuirá tu efectivo disponible y tu deuda sin duplicarse como gasto ordinario.'}
          </p>
          <button type="submit" disabled={busy} className="w-full min-h-[46px] rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white cursor-pointer">
            {busy ? 'Aplicando abono...' : 'Confirmar abono'}
          </button>
        </form>
      </SheetModal>

      {/* Modal: Payment History */}
      <SheetModal
        open={Boolean(historyTarget)}
        onClose={() => setHistoryTarget(null)}
        title="Historial de abonos"
        subtitle={historyTarget?.concept}
        maxWidthClass="max-w-md"
      >
        {selectedHistory.length === 0 ? (
          <p className="text-sm text-[#A1A1B5] py-4">Aún no hay abonos registrados para este acuerdo.</p>
        ) : (
          <div className="divide-y divide-white/8">
            {selectedHistory.map((p) => (
              <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm text-white">{formatDateMX(p.date)} · {p.method}</p>
                  {p.note && <p className="text-xs text-[#A1A1B5]">{p.note}</p>}
                </div>
                <span className="font-mono text-sm font-semibold text-emerald-400 tabular-nums">
                  {formatMXN(p.amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </SheetModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Eliminar registro"
        description={`¿Eliminar "${deleteTarget?.concept}"? Los movimientos de efectivo ya aplicados en tu historial contable se conservarán para no alterar saldos pasados.`}
        confirmLabel="Eliminar"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            if (isRec) await deleteReceivable(deleteTarget.id);
            else await deleteDebt(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
};
