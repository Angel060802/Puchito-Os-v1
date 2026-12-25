import React, { useEffect, useMemo, useState } from 'react';
import { BookHeart, Compass, Plus, Trash2, Wind } from 'lucide-react';
import { useData } from '../context/DataContext';
import { formatDateMX, getTodayMX } from '../lib/format';
import { JournalEntryRecord, MoodType, MOTIVATIONAL_QUOTES } from '../lib/types';
import {
  ConfirmDialog,
  EmptyState,
  FieldLabel,
  inputClass,
  SheetModal,
} from '../components/ui/Primitives';

const MOODS: { id: MoodType; label: string }[] = [
  { id: 'excelente', label: 'Excelente' },
  { id: 'bien', label: 'Bien' },
  { id: 'tranquilo', label: 'Tranquilo' },
  { id: 'cansado', label: 'Cansado' },
  { id: 'estresado', label: 'Estresado' },
  { id: 'triste', label: 'Triste' },
];

type Tab = 'diario' | 'respirar' | 'mal_dia';

export const BienestarView: React.FC = () => {
  const { journalEntries, addJournalEntry, deleteJournalEntry, notify } = useData();
  const [tab, setTab] = useState<Tab>('diario');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<JournalEntryRecord | null>(null);
  const [busy, setBusy] = useState(false);

  // Journal form
  const [date, setDate] = useState(getTodayMX());
  const [mood, setMood] = useState<MoodType>('bien');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [reflection, setReflection] = useState('');

  // Breathing timer (4-4-6)
  const [breathing, setBreathing] = useState(false);
  const [phase, setPhase] = useState<'in' | 'hold' | 'out'>('in');
  const [secondsLeft, setSecondsLeft] = useState(4);
  const [cycles, setCycles] = useState(0);

  useEffect(() => {
    if (!breathing) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;
        setPhase((p) => {
          if (p === 'in') return 'hold';
          if (p === 'hold') return 'out';
          setCycles((c) => c + 1);
          return 'in';
        });
        return phase === 'in' ? 4 : phase === 'hold' ? 6 : 4;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [breathing, phase]);

  const sortedEntries = useMemo(
    () => [...journalEntries].sort((a, b) => b.date.localeCompare(a.date)),
    [journalEntries]
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      notify('warning', 'Escribe un título y lo que quieres registrar.');
      return;
    }
    setBusy(true);
    try {
      await addJournalEntry({
        date,
        mood,
        title: title.trim(),
        content: content.trim(),
        reflection: reflection.trim() || undefined,
      });
      setTitle('');
      setContent('');
      setReflection('');
      setModalOpen(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Bienestar</h1>
          <p className="text-xs text-[#A1A1B5] mt-0.5">
            Un espacio privado para despejar la mente y registrar cómo te sientes.
          </p>
        </div>
        {tab === 'diario' && (
          <button
            type="button"
            onClick={() => {
              setDate(getTodayMX());
              setMood('bien');
              setModalOpen(true);
            }}
            className="min-h-[44px] px-5 rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Nueva entrada
          </button>
        )}
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'diario', label: 'Diario y ánimo' },
            { id: 'respirar', label: 'Respiración' },
            { id: 'mal_dia', label: 'Cuando tengas un mal día' },
          ] as { id: Tab; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              tab === t.id ? 'bg-violet-600 text-white' : 'bg-[#12121A] text-[#A1A1B5] border border-white/8 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'diario' && (
        sortedEntries.length === 0 ? (
          <EmptyState
            icon={<BookHeart className="w-6 h-6" />}
            title="Tu diario está listo"
            description="Escribe cómo estuvo tu día, tu estado de ánimo y alguna reflexión. Solo tú tienes acceso a estas notas."
            actionLabel="Escribir primera entrada"
            onAction={() => setModalOpen(true)}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sortedEntries.map((entry) => (
              <div key={entry.id} className="rounded-2xl bg-[#12121A] border border-white/8 p-5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-violet-300 capitalize">
                      {formatDateMX(entry.date)} · Ánimo: {entry.mood}
                    </p>
                    <h4 className="mt-1 font-display text-lg font-semibold text-white">{entry.title}</h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(entry)}
                    aria-label="Eliminar entrada"
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#71718A] hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-sm text-[#D4D4E0] leading-relaxed whitespace-pre-line">{entry.content}</p>
                {entry.reflection && (
                  <p className="text-xs text-[#A1A1B5] italic pt-2.5 border-t border-white/6">
                    Reflexión: {entry.reflection}
                  </p>
                )}
              </div>
            ))}
          </div>
        )
      )}

      {tab === 'respirar' && (
        <div className="rounded-3xl bg-[#12121A] border border-white/8 p-8 flex flex-col items-center text-center">
          <Wind className="w-6 h-6 text-violet-300 mb-2" />
          <h3 className="font-display text-xl font-bold text-white">Respiración guiada 4-4-6</h3>
          <p className="text-xs text-[#A1A1B5] mt-1 max-w-sm">
            Inhala 4 segundos, sostén 4 segundos y exhala suavemente durante 6 segundos para reducir tensión.
          </p>

          <div className="my-8 relative flex items-center justify-center w-48 h-48">
            <div
              className={`absolute inset-0 rounded-full bg-violet-500/20 border border-violet-400/40 transition-transform duration-1000 ease-in-out ${
                breathing
                  ? phase === 'in'
                    ? 'scale-110'
                    : phase === 'hold'
                      ? 'scale-110'
                      : 'scale-75'
                  : 'scale-90'
              }`}
            />
            <div className="relative z-10">
              <p className="font-display text-lg font-semibold text-white">
                {!breathing ? 'Listo' : phase === 'in' ? 'Inhala' : phase === 'hold' ? 'Sostén' : 'Exhala'}
              </p>
              <p className="font-mono text-4xl font-bold text-violet-300 tabular-nums mt-1">
                {breathing ? secondsLeft : '4'}
              </p>
            </div>
          </div>

          <p className="text-xs text-[#A1A1B5] mb-4 font-mono tabular-nums">
            Ciclos completados: {cycles}
          </p>

          <button
            type="button"
            onClick={() => {
              if (breathing) {
                setBreathing(false);
              } else {
                setPhase('in');
                setSecondsLeft(4);
                setBreathing(true);
              }
            }}
            className="min-h-[46px] px-8 rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white cursor-pointer"
          >
            {breathing ? 'Pausar' : 'Iniciar ejercicio'}
          </button>
        </div>
      )}

      {tab === 'mal_dia' && (
        <div className="space-y-4">
          <div className="rounded-3xl bg-[#12121A] border border-violet-500/25 p-6 sm:p-8">
            <Compass className="w-6 h-6 text-violet-300 mb-3" />
            <h3 className="font-display text-2xl font-bold text-white">
              Cuando tengas un mal día
            </h3>
            <p className="mt-3 text-sm text-[#D4D4E0] leading-relaxed max-w-2xl">
              No tienes que resolver toda la semana hoy. Permítete bajar el ritmo por unos minutos. Una mala jornada no invalida el esfuerzo que ya construiste ni define quién eres.
            </p>
            <ol className="mt-5 space-y-3 text-sm text-[#E4E4EC] list-decimal list-inside">
              <li>Toma un vaso de agua y aléjate 5 minutos de las pantallas.</li>
              <li>Haz 3 ciclos en la pestaña <strong className="text-white">Respiración</strong>.</li>
              <li>Escribe en tu diario qué te pesa hoy, sin juzgarte.</li>
              <li>Elige una sola cosa pequeña que sí esté bajo tu control y descansa.</li>
            </ol>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {MOTIVATIONAL_QUOTES.slice(0, 4).map((q, i) => (
              <div key={i} className="rounded-2xl bg-[#12121A] border border-white/8 p-5">
                <p className="text-sm text-[#D4D4E0] italic leading-relaxed">“{q}”</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <SheetModal open={modalOpen} onClose={() => setModalOpen(false)} title="Nueva entrada en tu diario">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="j-date">Fecha</FieldLabel>
              <input id="j-date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
            </div>
            <div>
              <FieldLabel htmlFor="j-mood">Estado de ánimo</FieldLabel>
              <div className="grid grid-cols-3 gap-1.5">
                {MOODS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMood(m.id)}
                    className={`min-h-[36px] rounded-lg text-[11px] font-medium border cursor-pointer ${
                      mood === m.id ? 'bg-violet-600 border-violet-500 text-white' : 'bg-[#0D0D14] border-white/10 text-[#A1A1B5]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="j-title">Título</FieldLabel>
            <input id="j-title" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej. Un día intenso pero con aprendizajes" className={inputClass} />
          </div>
          <div>
            <FieldLabel htmlFor="j-content">¿Cómo te sientes hoy?</FieldLabel>
            <textarea id="j-content" rows={4} required value={content} onChange={(e) => setContent(e.target.value)} placeholder="Escribe libremente..." className={inputClass} />
          </div>
          <div>
            <FieldLabel htmlFor="j-ref" optional>Reflexión o gratitud</FieldLabel>
            <input id="j-ref" value={reflection} onChange={(e) => setReflection(e.target.value)} placeholder="Algo que te ayude a cerrar el día..." className={inputClass} />
          </div>
          <button type="submit" disabled={busy} className="w-full min-h-[46px] rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white cursor-pointer">
            Guardar entrada
          </button>
        </form>
      </SheetModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Eliminar entrada"
        description={`¿Deseas eliminar "${deleteTarget?.title}"?`}
        confirmLabel="Eliminar"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteJournalEntry(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
};
