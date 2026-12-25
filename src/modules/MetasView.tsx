import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Flame,
  Plus,
  Target,
  Trash2,
  Trophy,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { formatDateMX, getTodayMX } from '../lib/format';
import {
  ACHIEVEMENTS,
  computeLevelFromXp,
  PersonalGoalRecord,
  TaskRecord,
} from '../lib/types';
import {
  ConfirmDialog,
  EmptyState,
  FieldLabel,
  inputClass,
  selectClass,
  SheetModal,
} from '../components/ui/Primitives';

type Tab = 'tareas' | 'misiones' | 'metas' | 'logros';

export const MetasView: React.FC = () => {
  const {
    profile,
    goals,
    tasks,
    xpEvents,
    addGoal,
    updateGoal,
    deleteGoal,
    addTask,
    toggleTaskComplete,
    deleteTask,
    notify,
  } = useData();

  const [tab, setTab] = useState<Tab>('tareas');
  const [taskModal, setTaskModal] = useState(false);
  const [goalModal, setGoalModal] = useState(false);
  const [deleteGoalTarget, setDeleteGoalTarget] = useState<PersonalGoalRecord | null>(null);
  const [deleteTaskTarget, setDeleteTaskTarget] = useState<TaskRecord | null>(null);
  const [progressGoal, setProgressGoal] = useState<PersonalGoalRecord | null>(null);
  const [newProgressVal, setNewProgressVal] = useState('');
  const [busy, setBusy] = useState(false);

  // Task form
  const [tKind, setTKind] = useState<TaskRecord['kind']>('task');
  const [tTitle, setTTitle] = useState('');
  const [tPriority, setTPriority] = useState<TaskRecord['priority']>('media');
  const [tDue, setTDue] = useState('');
  const [tXp, setTXp] = useState('25');
  const [tNotes, setTNotes] = useState('');

  // Goal form
  const [gArea, setGArea] = useState<PersonalGoalRecord['area']>('personal');
  const [gTitle, setGTitle] = useState('');
  const [gTarget, setGTarget] = useState('');
  const [gCurrent, setGCurrent] = useState('0');
  const [gUnit, setGUnit] = useState('');
  const [gDeadline, setGDeadline] = useState('');
  const [gNotes, setGNotes] = useState('');

  const levelInfo = computeLevelFromXp(profile?.xp ?? 0);
  const unlockedSet = useMemo(() => new Set(xpEvents.map((e) => e.id)), [xpEvents]);

  const regularTasks = useMemo(
    () => tasks.filter((t) => t.kind === 'task' || t.kind === 'habit').sort((a, b) => Number(a.completed) - Number(b.completed)),
    [tasks]
  );
  const missions = useMemo(
    () => tasks.filter((t) => t.kind === 'daily_mission' || t.kind === 'weekly_mission').sort((a, b) => Number(a.completed) - Number(b.completed)),
    [tasks]
  );

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tTitle.trim()) {
      notify('warning', 'Escribe un título.');
      return;
    }
    setBusy(true);
    try {
      await addTask({
        kind: tKind,
        title: tTitle.trim(),
        priority: tPriority,
        dueDate: tDue || undefined,
        xpReward: Math.min(300, Math.max(5, parseInt(tXp, 10) || 25)),
        notes: tNotes.trim() || undefined,
      });
      setTTitle('');
      setTDue('');
      setTNotes('');
      setTaskModal(false);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetNum = parseFloat(gTarget);
    const currNum = parseFloat(gCurrent || '0');
    if (!gTitle.trim() || !Number.isFinite(targetNum) || targetNum <= 0) {
      notify('warning', 'Completa el título y objetivo numérico.');
      return;
    }
    setBusy(true);
    try {
      await addGoal({
        area: gArea,
        title: gTitle.trim(),
        targetValue: targetNum,
        currentValue: Math.max(0, currNum),
        unit: gUnit.trim() || undefined,
        deadline: gDeadline || undefined,
        notes: gNotes.trim() || undefined,
      });
      setGTitle('');
      setGTarget('');
      setGCurrent('0');
      setGUnit('');
      setGDeadline('');
      setGNotes('');
      setGoalModal(false);
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!progressGoal) return;
    const val = Math.max(0, parseFloat(newProgressVal) || 0);
    setBusy(true);
    try {
      await updateGoal(progressGoal.id, {
        currentValue: val,
        status: val >= progressGoal.targetValue ? 'completed' : 'active',
      });
      setProgressGoal(null);
    } finally {
      setBusy(false);
    }
  };

  const openTaskModal = (defaultKind: TaskRecord['kind']) => {
    setTKind(defaultKind);
    setTTitle('');
    setTPriority('media');
    setTDue(defaultKind === 'daily_mission' ? getTodayMX() : '');
    setTXp(defaultKind === 'weekly_mission' ? '60' : defaultKind === 'daily_mission' ? '30' : '25');
    setTNotes('');
    setTaskModal(true);
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Metas y productividad</h1>
          <p className="text-xs text-[#A1A1B5] mt-0.5">
            Nivel {levelInfo.level} · {levelInfo.rankTitle} · {profile?.xp ?? 0} XP acumulados con acciones reales
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => openTaskModal(tab === 'misiones' ? 'daily_mission' : 'task')}
            className="min-h-[42px] px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {tab === 'misiones' ? 'Nueva misión' : 'Nueva tarea'}
          </button>
          <button
            type="button"
            onClick={() => setGoalModal(true)}
            className="min-h-[42px] px-4 rounded-xl bg-white/8 hover:bg-white/12 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
          >
            <Target className="w-4 h-4 text-violet-300" />
            Meta
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'tareas', label: 'Tareas y hábitos' },
            { id: 'misiones', label: 'Misiones' },
            { id: 'metas', label: 'Metas' },
            { id: 'logros', label: 'Logros y XP' },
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

      {/* Tareas / Misiones List */}
      {(tab === 'tareas' || tab === 'misiones') && (
        <div>
          {(tab === 'tareas' ? regularTasks : missions).length === 0 ? (
            <EmptyState
              icon={tab === 'misiones' ? <Flame className="w-6 h-6" /> : <CheckCircle2 className="w-6 h-6" />}
              title={tab === 'misiones' ? 'Crea tus misiones diarias y semanales' : 'Organiza tus pendientes y hábitos'}
              description="Cada actividad completada otorga experiencia una sola vez para evitar puntos duplicados."
              actionLabel={tab === 'misiones' ? 'Crear misión' : 'Crear primera tarea'}
              onAction={() => openTaskModal(tab === 'misiones' ? 'daily_mission' : 'task')}
            />
          ) : (
            <div className="rounded-2xl bg-[#12121A] border border-white/8 divide-y divide-white/6">
              {(tab === 'tareas' ? regularTasks : missions).map((task) => (
                <div key={task.id} className="px-4 py-3.5 flex items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => toggleTaskComplete(task)}
                    aria-label={task.completed ? 'Marcar pendiente' : 'Marcar completada'}
                    className="min-w-[40px] min-h-[40px] -ml-1 flex items-center justify-center rounded-xl hover:bg-white/6 cursor-pointer shrink-0"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <Circle className="w-5 h-5 text-[#71718A]" />
                    )}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium ${task.completed ? 'line-through text-[#71718A]' : 'text-[#F4F4F6]'}`}>
                      {task.title}
                    </p>
                    <p className="text-xs text-[#A1A1B5] mt-0.5">
                      {task.kind === 'habit' ? 'Hábito' : task.kind === 'daily_mission' ? 'Misión diaria' : task.kind === 'weekly_mission' ? 'Misión semanal' : 'Tarea'}
                      {' · '}Prioridad {task.priority}
                      {task.dueDate ? ` · ${formatDateMX(task.dueDate)}` : ''}
                      {(task.streak ?? 0) > 0 ? ` · Racha ${task.streak}` : ''}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-violet-300 tabular-nums shrink-0">
                    +{task.xpReward} XP
                  </span>
                  <button
                    type="button"
                    onClick={() => setDeleteTaskTarget(task)}
                    aria-label="Eliminar tarea"
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#71718A] hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Metas */}
      {tab === 'metas' && (
        <div>
          {goals.length === 0 ? (
            <EmptyState
              icon={<Target className="w-6 h-6" />}
              title="Define tus metas medibles"
              description="Separa tus objetivos personales, financieros y laborales con fecha límite y progreso claro."
              actionLabel="Crear primera meta"
              onAction={() => setGoalModal(true)}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {goals.map((g) => {
                const pct = Math.min(100, Math.round((g.currentValue / g.targetValue) * 100));
                return (
                  <div key={g.id} className="rounded-2xl bg-[#12121A] border border-white/8 p-5 flex flex-col justify-between gap-4">
                    <div>
                      <p className="text-xs text-violet-300 capitalize">
                        {g.area}{g.deadline ? ` · Meta: ${formatDateMX(g.deadline)}` : ''}{g.status === 'completed' ? ' · Completada' : ''}
                      </p>
                      <h4 className="mt-1 font-display text-lg font-semibold text-white">{g.title}</h4>
                      <div className="mt-3 h-2.5 rounded-full bg-white/8 overflow-hidden">
                        <div className={`h-full rounded-full ${g.status === 'completed' ? 'bg-emerald-500' : 'bg-violet-500'}`} style={{ width: `${pct}%` }} />
                      </div>
                      <p className="mt-2 font-mono text-xs text-[#D4D4E0] tabular-nums">
                        {g.currentValue} / {g.targetValue} {g.unit || ''} ({pct}%)
                      </p>
                      {g.notes && <p className="mt-1.5 text-xs text-[#71718A]">{g.notes}</p>}
                    </div>
                    <div className="flex items-center gap-2 pt-3 border-t border-white/6">
                      <button
                        type="button"
                        onClick={() => {
                          setProgressGoal(g);
                          setNewProgressVal(String(g.currentValue));
                        }}
                        className="min-h-[38px] px-3.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white cursor-pointer"
                      >
                        Actualizar avance
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteGoalTarget(g)}
                        aria-label="Eliminar meta"
                        className="ml-auto min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl text-[#71718A] hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Logros y XP */}
      {tab === 'logros' && (
        <div className="space-y-5">
          <div className="rounded-2xl bg-[#12121A] border border-white/8 p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs text-[#A1A1B5]">Rango actual</p>
                <h3 className="font-display text-2xl font-bold text-white mt-0.5">
                  Nivel {levelInfo.level} · {levelInfo.rankTitle}
                </h3>
                <p className="text-xs text-[#A1A1B5] mt-1">
                  Racha activa: {profile?.streakDays ?? 0} {(profile?.streakDays ?? 0) === 1 ? 'día' : 'días'}
                </p>
              </div>
              <p className="font-mono text-2xl font-bold text-violet-300 tabular-nums">{profile?.xp ?? 0} XP</p>
            </div>
            <div className="mt-4 h-2.5 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full rounded-full bg-violet-500" style={{ width: `${levelInfo.progressPct}%` }} />
            </div>
            <p className="mt-1.5 text-xs text-[#71718A] font-mono tabular-nums">
              {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP para nivel {levelInfo.level + 1}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {ACHIEVEMENTS.map((ach) => {
              const unlocked = unlockedSet.has(ach.id) || (ach.id === 'level_3' && levelInfo.level >= 3);
              return (
                <div
                  key={ach.id}
                  className={`rounded-2xl border p-4 ${
                    unlocked ? 'bg-violet-500/10 border-violet-500/35' : 'bg-[#12121A] border-white/8 opacity-75'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <Trophy className={`w-5 h-5 shrink-0 ${unlocked ? 'text-violet-300' : 'text-[#71718A]'}`} />
                    <span className="font-mono text-xs text-[#A1A1B5] tabular-nums">+{ach.xp} XP</span>
                  </div>
                  <h4 className="mt-2.5 font-display text-sm font-semibold text-white">{ach.title}</h4>
                  <p className="mt-1 text-xs text-[#A1A1B5]">{ach.desc}</p>
                  <p className={`mt-2 text-[11px] font-medium ${unlocked ? 'text-emerald-400' : 'text-[#71718A]'}`}>
                    {unlocked ? 'Desbloqueado' : 'Por desbloquear'}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Modal: Task */}
      <SheetModal open={taskModal} onClose={() => setTaskModal(false)} title="Nueva actividad o misión" maxWidthClass="max-w-md">
        <form onSubmit={handleSaveTask} className="space-y-4">
          <div>
            <FieldLabel htmlFor="tk-kind">Tipo</FieldLabel>
            <select id="tk-kind" value={tKind} onChange={(e) => setTKind(e.target.value as TaskRecord['kind'])} className={selectClass}>
              <option value="task">Tarea</option>
              <option value="habit">Hábito diario</option>
              <option value="daily_mission">Misión diaria</option>
              <option value="weekly_mission">Misión semanal</option>
            </select>
          </div>
          <div>
            <FieldLabel htmlFor="tk-title">Título</FieldLabel>
            <input id="tk-title" required value={tTitle} onChange={(e) => setTTitle(e.target.value)} placeholder="Ej. Revisar presupuesto semanal" className={inputClass} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <FieldLabel htmlFor="tk-pri">Prioridad</FieldLabel>
              <select id="tk-pri" value={tPriority} onChange={(e) => setTPriority(e.target.value as TaskRecord['priority'])} className={selectClass}>
                <option value="alta">Alta</option>
                <option value="media">Media</option>
                <option value="baja">Baja</option>
              </select>
            </div>
            <div>
              <FieldLabel htmlFor="tk-xp">XP</FieldLabel>
              <input id="tk-xp" type="number" min="5" max="300" value={tXp} onChange={(e) => setTXp(e.target.value)} className={`${inputClass} font-mono`} />
            </div>
            <div>
              <FieldLabel htmlFor="tk-due" optional>Fecha</FieldLabel>
              <input id="tk-due" type="date" value={tDue} onChange={(e) => setTDue(e.target.value)} className={inputClass} />
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="tk-notes" optional>Notas</FieldLabel>
            <textarea id="tk-notes" rows={2} value={tNotes} onChange={(e) => setTNotes(e.target.value)} className={inputClass} />
          </div>
          <button type="submit" disabled={busy} className="w-full min-h-[46px] rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white cursor-pointer">
            Guardar
          </button>
        </form>
      </SheetModal>

      {/* Modal: Goal */}
      <SheetModal open={goalModal} onClose={() => setGoalModal(false)} title="Nueva meta medible" maxWidthClass="max-w-md">
        <form onSubmit={handleSaveGoal} className="space-y-4">
          <div>
            <FieldLabel htmlFor="gl-area">Área</FieldLabel>
            <select id="gl-area" value={gArea} onChange={(e) => setGArea(e.target.value as PersonalGoalRecord['area'])} className={selectClass}>
              <option value="personal">Personal</option>
              <option value="financiera">Financiera</option>
              <option value="laboral">Laboral</option>
            </select>
          </div>
          <div>
            <FieldLabel htmlFor="gl-title">Título</FieldLabel>
            <input id="gl-title" required value={gTitle} onChange={(e) => setGTitle(e.target.value)} placeholder="Ej. Entrenar 16 días este mes" className={inputClass} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <FieldLabel htmlFor="gl-curr">Actual</FieldLabel>
              <input id="gl-curr" type="number" min="0" step="0.1" value={gCurrent} onChange={(e) => setGCurrent(e.target.value)} className={`${inputClass} font-mono`} />
            </div>
            <div>
              <FieldLabel htmlFor="gl-tgt">Objetivo</FieldLabel>
              <input id="gl-tgt" type="number" min="1" step="0.1" required value={gTarget} onChange={(e) => setGTarget(e.target.value)} className={`${inputClass} font-mono`} />
            </div>
            <div>
              <FieldLabel htmlFor="gl-unit" optional>Unidad</FieldLabel>
              <input id="gl-unit" value={gUnit} onChange={(e) => setGUnit(e.target.value)} placeholder="días, km..." className={inputClass} />
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="gl-date" optional>Fecha límite</FieldLabel>
            <input id="gl-date" type="date" value={gDeadline} onChange={(e) => setGDeadline(e.target.value)} className={inputClass} />
          </div>
          <div>
            <FieldLabel htmlFor="gl-notes" optional>Notas</FieldLabel>
            <textarea id="gl-notes" rows={2} value={gNotes} onChange={(e) => setGNotes(e.target.value)} className={inputClass} />
          </div>
          <button type="submit" disabled={busy} className="w-full min-h-[46px] rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white cursor-pointer">
            Crear meta
          </button>
        </form>
      </SheetModal>

      {/* Modal: Update Goal Progress */}
      <SheetModal open={Boolean(progressGoal)} onClose={() => setProgressGoal(null)} title="Actualizar progreso" subtitle={progressGoal?.title} maxWidthClass="max-w-sm">
        <form onSubmit={handleUpdateProgress} className="space-y-4">
          <div>
            <FieldLabel htmlFor="pg-val">Progreso actual (objetivo: {progressGoal?.targetValue} {progressGoal?.unit || ''})</FieldLabel>
            <input id="pg-val" type="number" step="0.1" min="0" required value={newProgressVal} onChange={(e) => setNewProgressVal(e.target.value)} className={`${inputClass} font-mono`} />
          </div>
          <button type="submit" disabled={busy} className="w-full min-h-[46px] rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white cursor-pointer">
            Guardar avance
          </button>
        </form>
      </SheetModal>

      <ConfirmDialog
        open={Boolean(deleteGoalTarget)}
        title="Eliminar meta"
        description={`¿Eliminar "${deleteGoalTarget?.title}"?`}
        confirmLabel="Eliminar"
        danger
        onCancel={() => setDeleteGoalTarget(null)}
        onConfirm={async () => {
          if (deleteGoalTarget) {
            await deleteGoal(deleteGoalTarget.id);
            setDeleteGoalTarget(null);
          }
        }}
      />
      <ConfirmDialog
        open={Boolean(deleteTaskTarget)}
        title="Eliminar actividad"
        description={`¿Eliminar "${deleteTaskTarget?.title}"?`}
        confirmLabel="Eliminar"
        danger
        onCancel={() => setDeleteTaskTarget(null)}
        onConfirm={async () => {
          if (deleteTaskTarget) {
            await deleteTask(deleteTaskTarget.id);
            setDeleteTaskTarget(null);
          }
        }}
      />
    </div>
  );
};
