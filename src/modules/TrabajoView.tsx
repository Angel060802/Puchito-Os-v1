import React, { useMemo, useState } from 'react';
import { Briefcase, Plus, Receipt, ShieldAlert, Trash2 } from 'lucide-react';
import { useData } from '../context/DataContext';
import { formatDateMX, formatMXN, getTodayMX } from '../lib/format';
import { PAYMENT_METHODS, WorkTripRecord } from '../lib/types';
import {
  ConfirmDialog,
  EmptyState,
  FieldLabel,
  inputClass,
  selectClass,
  SheetModal,
} from '../components/ui/Primitives';

export const TrabajoView: React.FC = () => {
  const {
    workTrips,
    workExpenses,
    addWorkTrip,
    updateWorkTrip,
    deleteWorkTrip,
    addWorkExpense,
    deleteWorkExpense,
    notify,
  } = useData();

  const [tripModal, setTripModal] = useState(false);
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [expModal, setExpModal] = useState(false);
  const [deleteTripTarget, setDeleteTripTarget] = useState<WorkTripRecord | null>(null);
  const [busy, setBusy] = useState(false);

  // Trip form
  const [title, setTitle] = useState('');
  const [destination, setDestination] = useState('');
  const [date, setDate] = useState(getTodayMX());
  const [endDate, setEndDate] = useState('');
  const [budget, setBudget] = useState('');
  const [pendingActivities, setPendingActivities] = useState('');
  const [pendingReceipts, setPendingReceipts] = useState('');
  const [notes, setNotes] = useState('');

  // Expense form
  const [expConcept, setExpConcept] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expDate, setExpDate] = useState(getTodayMX());
  const [hasReceipt, setHasReceipt] = useState(true);
  const [expNotes, setExpNotes] = useState('');
  const [alsoLogPersonal, setAlsoLogPersonal] = useState(false);
  const [personalMethod, setPersonalMethod] = useState(PAYMENT_METHODS[0]);

  const sortedTrips = useMemo(
    () => [...workTrips].sort((a, b) => b.date.localeCompare(a.date)),
    [workTrips]
  );

  const activeTrip = useMemo(
    () => sortedTrips.find((t) => t.id === selectedTripId) || sortedTrips[0] || null,
    [sortedTrips, selectedTripId]
  );

  const tripExpenses = useMemo(
    () =>
      activeTrip
        ? workExpenses.filter((e) => e.tripId === activeTrip.id).sort((a, b) => b.date.localeCompare(a.date))
        : [],
    [workExpenses, activeTrip]
  );

  const handleCreateTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    const budgetNum = parseFloat(budget || '0');
    if (!title.trim() || !Number.isFinite(budgetNum) || budgetNum < 0) {
      notify('warning', 'Completa el nombre y presupuesto recibido.');
      return;
    }
    setBusy(true);
    try {
      const id = await addWorkTrip({
        title: title.trim(),
        destination: destination.trim() || undefined,
        date,
        endDate: endDate || undefined,
        budgetReceived: budgetNum,
        pendingActivities: pendingActivities.trim() || undefined,
        pendingReceipts: pendingReceipts.trim() || undefined,
        notes: notes.trim() || undefined,
        status: 'active',
      });
      setSelectedTripId(id);
      setTitle('');
      setDestination('');
      setBudget('');
      setPendingActivities('');
      setPendingReceipts('');
      setNotes('');
      setTripModal(false);
    } finally {
      setBusy(false);
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrip) return;
    const amt = parseFloat(expAmount);
    if (!expConcept.trim() || !Number.isFinite(amt) || amt <= 0) {
      notify('warning', 'Ingresa concepto y monto válido.');
      return;
    }
    setBusy(true);
    try {
      await addWorkExpense(
        activeTrip,
        {
          concept: expConcept.trim(),
          amount: amt,
          date: expDate,
          hasReceipt,
          notes: expNotes.trim() || undefined,
        },
        alsoLogPersonal,
        personalMethod
      );
      setExpConcept('');
      setExpAmount('');
      setExpNotes('');
      setAlsoLogPersonal(false);
      setExpModal(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Trabajo y viáticos</h1>
          <p className="text-xs text-[#A1A1B5] mt-0.5">
            Espacio independiente de tus finanzas personales.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setTripModal(true)}
          className="min-h-[44px] px-5 rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Nueva comisión
        </button>
      </div>

      {/* Privacy Notice */}
      <div className="rounded-xl bg-[#12121A] border border-white/8 px-4 py-3 flex items-start gap-3 text-xs text-[#A1A1B5]">
        <ShieldAlert className="w-4 h-4 text-violet-300 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Herramienta personal de organización. Los gastos de comisión no se descuentan automáticamente de tus finanzas personales salvo que tú lo actives manualmente. No almacenes información institucional confidencial ni datos personales de terceros.
        </p>
      </div>

      {sortedTrips.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="w-6 h-6" />}
          title="Sin comisiones o viajes registrados"
          description="Controla presupuesto recibido, gastos, comprobantes pendientes y actividades de cada viaje laboral."
          actionLabel="Registrar primera comisión"
          onAction={() => setTripModal(true)}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Trips selector list */}
          <div className="lg:col-span-4 space-y-2.5">
            {sortedTrips.map((trip) => {
              const remaining = trip.budgetReceived - trip.spentAmount;
              const isSelected = activeTrip?.id === trip.id;
              return (
                <button
                  key={trip.id}
                  type="button"
                  onClick={() => setSelectedTripId(trip.id)}
                  className={`w-full text-left rounded-2xl p-4 border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-violet-500/12 border-violet-500/45'
                      : 'bg-[#12121A] border-white/8 hover:border-white/15'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-display text-sm font-semibold text-white truncate">{trip.title}</h4>
                    <span className="text-[11px] text-[#A1A1B5] shrink-0">
                      {trip.status === 'closed' ? 'Cerrada' : 'Activa'}
                    </span>
                  </div>
                  <p className="text-xs text-[#A1A1B5] mt-1">
                    {formatDateMX(trip.date)}{trip.destination ? ` · ${trip.destination}` : ''}
                  </p>
                  <p className={`mt-2 font-mono text-xs font-semibold tabular-nums ${remaining < 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                    Saldo restante: {formatMXN(remaining)}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Active trip detail */}
          {activeTrip && (
            <div className="lg:col-span-8 space-y-4">
              <div className="rounded-2xl bg-[#12121A] border border-white/8 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-violet-300">
                      {activeTrip.status === 'closed' ? 'Comisión cerrada' : 'Comisión activa'} · {formatDateMX(activeTrip.date)}
                      {activeTrip.endDate ? ` al ${formatDateMX(activeTrip.endDate)}` : ''}
                    </p>
                    <h3 className="mt-1 font-display text-xl font-bold text-white">{activeTrip.title}</h3>
                    {activeTrip.destination && <p className="text-sm text-[#A1A1B5]">{activeTrip.destination}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateWorkTrip(activeTrip.id, { status: activeTrip.status === 'active' ? 'closed' : 'active' })}
                      className="min-h-[38px] px-3 rounded-xl bg-white/8 hover:bg-white/12 text-xs font-medium text-white cursor-pointer"
                    >
                      {activeTrip.status === 'active' ? 'Cerrar comisión' : 'Reabrir'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTripTarget(activeTrip)}
                      aria-label="Eliminar comisión"
                      className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl text-[#71718A] hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-3">
                  <div className="rounded-xl bg-[#0D0D14] p-3.5">
                    <p className="text-[11px] text-[#71718A]">Presupuesto</p>
                    <p className="font-mono text-base font-bold text-white tabular-nums mt-0.5">
                      {formatMXN(activeTrip.budgetReceived)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#0D0D14] p-3.5">
                    <p className="text-[11px] text-[#71718A]">Gastado</p>
                    <p className="font-mono text-base font-bold text-amber-300 tabular-nums mt-0.5">
                      {formatMXN(activeTrip.spentAmount)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#0D0D14] p-3.5">
                    <p className="text-[11px] text-[#71718A]">Restante</p>
                    <p className={`font-mono text-base font-bold tabular-nums mt-0.5 ${activeTrip.budgetReceived - activeTrip.spentAmount < 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                      {formatMXN(activeTrip.budgetReceived - activeTrip.spentAmount)}
                    </p>
                  </div>
                </div>

                {(activeTrip.pendingActivities || activeTrip.pendingReceipts || activeTrip.notes) && (
                  <div className="mt-4 pt-4 border-t border-white/6 space-y-2 text-xs text-[#D4D4E0]">
                    {activeTrip.pendingActivities && <p><strong className="text-white">Actividades pendientes:</strong> {activeTrip.pendingActivities}</p>}
                    {activeTrip.pendingReceipts && <p><strong className="text-white">Comprobantes pendientes:</strong> {activeTrip.pendingReceipts}</p>}
                    {activeTrip.notes && <p><strong className="text-white">Notas:</strong> {activeTrip.notes}</p>}
                  </div>
                )}
              </div>

              {/* Work expenses */}
              <div className="rounded-2xl bg-[#12121A] border border-white/8 p-5">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-display text-base font-semibold text-white">Gastos de la comisión</h4>
                  <button
                    type="button"
                    onClick={() => {
                      setExpConcept('');
                      setExpAmount('');
                      setExpDate(getTodayMX());
                      setHasReceipt(true);
                      setAlsoLogPersonal(false);
                      setExpModal(true);
                    }}
                    className="min-h-[38px] px-3.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    Agregar gasto
                  </button>
                </div>
                {tripExpenses.length === 0 ? (
                  <p className="text-sm text-[#71718A] py-4">Aún no hay gastos registrados en esta comisión.</p>
                ) : (
                  <div className="divide-y divide-white/6">
                    {tripExpenses.map((exp) => (
                      <div key={exp.id} className="py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm text-white truncate">{exp.concept}</p>
                          <p className="text-xs text-[#A1A1B5]">
                            {formatDateMX(exp.date)} · {exp.hasReceipt ? 'Con comprobante' : 'Comprobante pendiente'}
                            {exp.linkedPersonalTxId ? ' · Reflejado en finanzas' : ' · Solo laboral'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono text-sm font-semibold text-white tabular-nums">{formatMXN(exp.amount)}</span>
                          <button
                            type="button"
                            onClick={() => deleteWorkExpense(exp, activeTrip)}
                            aria-label="Eliminar gasto"
                            className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-[#71718A] hover:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal: New Work Trip */}
      <SheetModal open={tripModal} onClose={() => setTripModal(false)} title="Nueva comisión laboral">
        <form onSubmit={handleCreateTrip} className="space-y-4">
          <div>
            <FieldLabel htmlFor="wt-title">Comisión o viaje</FieldLabel>
            <input id="wt-title" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej. Supervisión regional" className={inputClass} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="wt-dest" optional>Lugar / destino</FieldLabel>
              <input id="wt-dest" value={destination} onChange={(e) => setDestination(e.target.value)} className={inputClass} />
            </div>
            <div>
              <FieldLabel htmlFor="wt-bud">Presupuesto recibido (MXN)</FieldLabel>
              <input id="wt-bud" type="number" step="0.01" min="0" required value={budget} onChange={(e) => setBudget(e.target.value)} className={`${inputClass} font-mono`} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="wt-date">Fecha inicio</FieldLabel>
              <input id="wt-date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
            </div>
            <div>
              <FieldLabel htmlFor="wt-end" optional>Fecha fin</FieldLabel>
              <input id="wt-end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className={inputClass} />
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="wt-act" optional>Actividades pendientes</FieldLabel>
            <textarea id="wt-act" rows={2} value={pendingActivities} onChange={(e) => setPendingActivities(e.target.value)} className={inputClass} />
          </div>
          <div>
            <FieldLabel htmlFor="wt-rec" optional>Comprobantes pendientes</FieldLabel>
            <textarea id="wt-rec" rows={2} value={pendingReceipts} onChange={(e) => setPendingReceipts(e.target.value)} className={inputClass} />
          </div>
          <div>
            <FieldLabel htmlFor="wt-notes" optional>Notas personales</FieldLabel>
            <textarea id="wt-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className={inputClass} />
          </div>
          <button type="submit" disabled={busy} className="w-full min-h-[46px] rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white cursor-pointer">
            Crear comisión
          </button>
        </form>
      </SheetModal>

      {/* Modal: Add Work Expense */}
      <SheetModal open={expModal} onClose={() => setExpModal(false)} title="Nuevo gasto laboral" subtitle={activeTrip?.title} maxWidthClass="max-w-md">
        <form onSubmit={handleAddExpense} className="space-y-4">
          <div>
            <FieldLabel htmlFor="we-con">Concepto</FieldLabel>
            <input id="we-con" required value={expConcept} onChange={(e) => setExpConcept(e.target.value)} placeholder="Ej. Combustible, comida, casetas" className={inputClass} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="we-amt">Monto (MXN)</FieldLabel>
              <input id="we-amt" type="number" step="0.01" min="0.01" required value={expAmount} onChange={(e) => setExpAmount(e.target.value)} className={`${inputClass} font-mono`} />
            </div>
            <div>
              <FieldLabel htmlFor="we-date">Fecha</FieldLabel>
              <input id="we-date" type="date" required value={expDate} onChange={(e) => setExpDate(e.target.value)} className={inputClass} />
            </div>
          </div>
          <label className="flex items-center gap-2.5 text-sm text-[#D4D4E0] cursor-pointer">
            <input type="checkbox" checked={hasReceipt} onChange={(e) => setHasReceipt(e.target.checked)} className="w-4 h-4 accent-violet-600" />
            Ya tengo comprobante / factura
          </label>
          <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#0D0D14] border border-white/8 text-xs text-[#D4D4E0] cursor-pointer">
            <input type="checkbox" checked={alsoLogPersonal} onChange={(e) => setAlsoLogPersonal(e.target.checked)} className="mt-0.5 w-4 h-4 accent-violet-600" />
            <span>Opcional: registrar también como gasto en mis finanzas personales (si lo pagaste de tu bolsillo).</span>
          </label>
          {alsoLogPersonal && (
            <div>
              <FieldLabel htmlFor="we-meth">Método personal</FieldLabel>
              <select id="we-meth" value={personalMethod} onChange={(e) => setPersonalMethod(e.target.value)} className={selectClass}>
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          )}
          <div>
            <FieldLabel htmlFor="we-notes" optional>Notas</FieldLabel>
            <input id="we-notes" value={expNotes} onChange={(e) => setExpNotes(e.target.value)} className={inputClass} />
          </div>
          <button type="submit" disabled={busy} className="w-full min-h-[46px] rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white cursor-pointer">
            Registrar gasto laboral
          </button>
        </form>
      </SheetModal>

      <ConfirmDialog
        open={Boolean(deleteTripTarget)}
        title="Eliminar comisión"
        description={`¿Eliminar "${deleteTripTarget?.title}"?`}
        confirmLabel="Eliminar"
        danger
        onCancel={() => setDeleteTripTarget(null)}
        onConfirm={async () => {
          if (deleteTripTarget) {
            await deleteWorkTrip(deleteTripTarget.id);
            setDeleteTripTarget(null);
          }
        }}
      />
    </div>
  );
};
