import React, { useMemo, useState } from 'react';
import { Gamepad2, Pencil, Plus, Trash2, Trophy } from 'lucide-react';
import { useData } from '../context/DataContext';
import { computeLevelFromXp, GameRecord } from '../lib/types';
import {
  ConfirmDialog,
  EmptyState,
  FieldLabel,
  inputClass,
  selectClass,
  SheetModal,
} from '../components/ui/Primitives';

const GAMING_BANNER = '/src/assets/images/puchito_gaming_banner_1798162114200.jpg';

const STATUS_LABELS: Record<GameRecord['status'], string> = {
  favorito: 'Favorito',
  jugando: 'Jugando',
  pendiente: 'Pendiente',
  completado: 'Completado',
};

export const GamingView: React.FC = () => {
  const { profile, games, addGame, updateGame, deleteGame, updateUserProfile, notify } = useData();
  const [filter, setFilter] = useState<'all' | GameRecord['status']>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<GameRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<GameRecord | null>(null);
  const [profileModal, setProfileModal] = useState(false);
  const [busy, setBusy] = useState(false);

  // Game form
  const [title, setTitle] = useState('');
  const [platform, setPlatform] = useState('PC / Consola');
  const [genre, setGenre] = useState('');
  const [status, setStatus] = useState<GameRecord['status']>('favorito');
  const [progressPct, setProgressPct] = useState('0');
  const [hoursPlayed, setHoursPlayed] = useState('0');
  const [rating, setRating] = useState('0');
  const [notes, setNotes] = useState('');

  // Gamer profile form
  const [gamerTag, setGamerTag] = useState(profile?.gamerTag || '');
  const [gamerBio, setGamerBio] = useState(profile?.gamerBio || '');

  const levelInfo = computeLevelFromXp(profile?.xp ?? 0);

  const visible = useMemo(
    () => games.filter((g) => (filter === 'all' ? true : g.status === filter)),
    [games, filter]
  );

  const totalHours = useMemo(() => games.reduce((s, g) => s + (g.hoursPlayed || 0), 0), [games]);
  const completedCount = useMemo(() => games.filter((g) => g.status === 'completado').length, [games]);

  const openCreate = (presetTitle = '') => {
    setEditing(null);
    setTitle(presetTitle);
    setPlatform('PC / Consola');
    setGenre(presetTitle === 'GTA' ? 'Acción / Mundo abierto' : presetTitle === 'Roblox' ? 'Sandbox / Multijugador' : '');
    setStatus('favorito');
    setProgressPct('0');
    setHoursPlayed('0');
    setRating('0');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (g: GameRecord) => {
    setEditing(g);
    setTitle(g.title);
    setPlatform(g.platform);
    setGenre(g.genre || '');
    setStatus(g.status);
    setProgressPct(String(g.progressPct));
    setHoursPlayed(String(g.hoursPlayed || 0));
    setRating(String(g.rating || 0));
    setNotes(g.notes || '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      notify('warning', 'Escribe el nombre del juego.');
      return;
    }
    setBusy(true);
    try {
      const payload = {
        title: title.trim(),
        platform: platform.trim() || 'Multiplataforma',
        genre: genre.trim() || undefined,
        status,
        progressPct: Math.min(100, Math.max(0, parseInt(progressPct, 10) || 0)),
        hoursPlayed: Math.max(0, parseFloat(hoursPlayed) || 0),
        rating: Math.min(10, Math.max(0, parseFloat(rating) || 0)),
        notes: notes.trim() || undefined,
      };
      if (editing) await updateGame(editing.id, payload);
      else await addGame(payload);
      setModalOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await updateUserProfile({ gamerTag: gamerTag.trim(), gamerBio: gamerBio.trim() });
      setProfileModal(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Gamer Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-[#12121A] border border-white/10 min-h-[200px] flex items-end">
        <img
          src={GAMING_BANNER}
          alt="Control gamer oscuro sobre escritorio"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090D] via-[#09090D]/60 to-transparent" />
        <div className="relative z-10 w-full p-5 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-violet-300">
              Perfil gamer · Nivel {levelInfo.level} ({levelInfo.rankTitle})
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
              {profile?.gamerTag || profile?.displayName || 'Mi Zona Gaming'}
            </h1>
            <p className="mt-1 text-sm text-[#D4D4E0]">
              {profile?.gamerBio || 'Edita tu perfil gamer y lleva el control de tus juegos favoritos, pendientes y completados.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setGamerTag(profile?.gamerTag || '');
                setGamerBio(profile?.gamerBio || '');
                setProfileModal(true);
              }}
              className="min-h-[42px] px-4 rounded-xl bg-white/10 hover:bg-white/16 text-xs font-semibold text-white cursor-pointer"
            >
              Editar perfil
            </button>
            <button
              type="button"
              onClick={() => openCreate()}
              className="min-h-[42px] px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Agregar juego
            </button>
          </div>
        </div>
      </section>

      {/* Stats Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl bg-[#12121A] border border-white/8 p-4">
          <p className="text-xs text-[#71718A]">Juegos registrados</p>
          <p className="font-mono text-xl font-bold text-white tabular-nums mt-1">{games.length}</p>
        </div>
        <div className="rounded-xl bg-[#12121A] border border-white/8 p-4">
          <p className="text-xs text-[#71718A]">Completados</p>
          <p className="font-mono text-xl font-bold text-emerald-400 tabular-nums mt-1">{completedCount}</p>
        </div>
        <div className="rounded-xl bg-[#12121A] border border-white/8 p-4">
          <p className="text-xs text-[#71718A]">Horas registradas</p>
          <p className="font-mono text-xl font-bold text-violet-300 tabular-nums mt-1">{totalHours} h</p>
        </div>
        <div className="rounded-xl bg-[#12121A] border border-white/8 p-4">
          <p className="text-xs text-[#71718A]">Experiencia global</p>
          <p className="font-mono text-xl font-bold text-white tabular-nums mt-1 flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-violet-400" />
            {profile?.xp ?? 0}
          </p>
        </div>
      </section>

      {/* Filter Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {(['all', 'favorito', 'jugando', 'pendiente', 'completado'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              filter === f ? 'bg-violet-600 text-white' : 'bg-[#12121A] text-[#A1A1B5] border border-white/8 hover:text-white'
            }`}
          >
            {f === 'all' ? 'Todos' : STATUS_LABELS[f]}
          </button>
        ))}
      </div>

      {/* Games Grid */}
      {visible.length === 0 ? (
        <div className="space-y-4">
          <EmptyState
            icon={<Gamepad2 className="w-6 h-6" />}
            title="Tu biblioteca gamer está vacía"
            description="Agrega tus juegos favoritos como Roblox, GTA u otros títulos para seguir tu progreso y calificación."
            actionLabel="Agregar primer juego"
            onAction={() => openCreate()}
          />
          <div className="flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => openCreate('Roblox')}
              className="min-h-[40px] px-4 rounded-xl bg-white/6 hover:bg-white/10 text-xs font-medium text-[#E4E4EC] cursor-pointer"
            >
              + Agregar Roblox rápido
            </button>
            <button
              type="button"
              onClick={() => openCreate('GTA')}
              className="min-h-[40px] px-4 rounded-xl bg-white/6 hover:bg-white/10 text-xs font-medium text-[#E4E4EC] cursor-pointer"
            >
              + Agregar GTA rápido
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visible.map((g) => (
            <div key={g.id} className="rounded-2xl bg-[#12121A] border border-white/8 p-5 flex flex-col justify-between gap-4">
              <div>
                <p className="text-xs text-violet-300">
                  {STATUS_LABELS[g.status]} · {g.platform}
                </p>
                <h4 className="mt-1 font-display text-lg font-semibold text-white">{g.title}</h4>
                {g.genre && <p className="text-xs text-[#A1A1B5]">{g.genre}</p>}

                <div className="mt-4">
                  <div className="flex justify-between text-xs text-[#A1A1B5] font-mono tabular-nums mb-1.5">
                    <span>Progreso</span>
                    <span>{g.progressPct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/8 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${g.status === 'completado' ? 'bg-emerald-500' : 'bg-violet-500'}`}
                      style={{ width: `${g.progressPct}%` }}
                    />
                  </div>
                </div>

                <p className="mt-3 text-xs text-[#71718A] font-mono tabular-nums">
                  {g.hoursPlayed ?? 0} hrs jugadas{(g.rating ?? 0) > 0 ? ` · Calificación ${g.rating}/10` : ''}
                </p>
                {g.notes && <p className="mt-1.5 text-xs text-[#A1A1B5] line-clamp-2">{g.notes}</p>}
              </div>

              <div className="flex items-center gap-2 pt-3 border-t border-white/6">
                <button
                  type="button"
                  onClick={() => openEdit(g)}
                  className="min-h-[38px] px-3 rounded-xl bg-white/6 hover:bg-white/10 text-xs font-medium text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(g)}
                  aria-label="Eliminar juego"
                  className="ml-auto min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl text-[#71718A] hover:text-red-400 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal: Game */}
      <SheetModal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Editar juego' : 'Agregar juego'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="gm-title">Nombre del juego</FieldLabel>
              <input id="gm-title" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej. Roblox, GTA..." className={inputClass} />
            </div>
            <div>
              <FieldLabel htmlFor="gm-plat">Plataforma</FieldLabel>
              <input id="gm-plat" value={platform} onChange={(e) => setPlatform(e.target.value)} placeholder="iPhone, PlayStation, Xbox, PC" className={inputClass} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="gm-stat">Estado</FieldLabel>
              <select id="gm-stat" value={status} onChange={(e) => setStatus(e.target.value as GameRecord['status'])} className={selectClass}>
                <option value="favorito">Favorito</option>
                <option value="jugando">Jugando</option>
                <option value="pendiente">Pendiente</option>
                <option value="completado">Completado</option>
              </select>
            </div>
            <div>
              <FieldLabel htmlFor="gm-gen" optional>Género</FieldLabel>
              <input id="gm-gen" value={genre} onChange={(e) => setGenre(e.target.value)} className={inputClass} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <FieldLabel htmlFor="gm-prog">Progreso (%)</FieldLabel>
              <input id="gm-prog" type="number" min="0" max="100" value={progressPct} onChange={(e) => setProgressPct(e.target.value)} className={`${inputClass} font-mono`} />
            </div>
            <div>
              <FieldLabel htmlFor="gm-hrs">Horas</FieldLabel>
              <input id="gm-hrs" type="number" min="0" step="0.5" value={hoursPlayed} onChange={(e) => setHoursPlayed(e.target.value)} className={`${inputClass} font-mono`} />
            </div>
            <div>
              <FieldLabel htmlFor="gm-rat">Nota /10</FieldLabel>
              <input id="gm-rat" type="number" min="0" max="10" step="0.5" value={rating} onChange={(e) => setRating(e.target.value)} className={`${inputClass} font-mono`} />
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="gm-notes" optional>Notas o metas del juego</FieldLabel>
            <textarea id="gm-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className={inputClass} />
          </div>
          <button type="submit" disabled={busy} className="w-full min-h-[46px] rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white cursor-pointer">
            {editing ? 'Guardar cambios' : 'Agregar a mi biblioteca'}
          </button>
        </form>
      </SheetModal>

      {/* Modal: Edit Gamer Profile */}
      <SheetModal open={profileModal} onClose={() => setProfileModal(false)} title="Perfil gamer" maxWidthClass="max-w-md">
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div>
            <FieldLabel htmlFor="gp-tag">Gamertag / apodo</FieldLabel>
            <input id="gp-tag" value={gamerTag} onChange={(e) => setGamerTag(e.target.value)} placeholder="Tu apodo gamer" className={inputClass} />
          </div>
          <div>
            <FieldLabel htmlFor="gp-bio" optional>Bio breve</FieldLabel>
            <textarea id="gp-bio" rows={2} value={gamerBio} onChange={(e) => setGamerBio(e.target.value)} placeholder="Tu estilo de juego..." className={inputClass} />
          </div>
          <button type="submit" disabled={busy} className="w-full min-h-[46px] rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white cursor-pointer">
            Guardar perfil
          </button>
        </form>
      </SheetModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Eliminar juego"
        description={`¿Quitar "${deleteTarget?.title}" de tu biblioteca?`}
        confirmLabel="Eliminar"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteGame(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
};
