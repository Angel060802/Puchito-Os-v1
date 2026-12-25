import React, { useEffect, useMemo, useRef, useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import {
  ChevronRight,
  Heart,
  MailOpen,
  Shuffle,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { getTodayMX } from '../lib/format';
import {
  ALL_COUPONS_WITH_SPECIAL,
  ALL_LETTERS,
  EnvelopeTheme,
  FlattenedLetter,
  PRELOADED_ENVELOPES,
  PreloadedEnvelope,
  SUBTLE_WHISPERS,
} from '../data/nosotrosContent';
import { CositasParaTiTab } from './nosotros/CositasParaTiTab';

type NosotrosTab = 'sobres' | 'hoy' | 'favoritas' | 'regalos';

const THEME_STYLES: Record<
  EnvelopeTheme,
  {
    surface: string;
    flap: string;
    border: string;
    seal: string;
    sealGlow: string;
    accentText: string;
    letterGlow: string;
  }
> = {
  morado: {
    surface: 'from-[#221738] via-[#19122B] to-[#120D1F]',
    flap: 'from-[#322154] to-[#23173B]',
    border: 'border-violet-400/25 hover:border-violet-300/55',
    seal: 'bg-[#7C3AED] text-violet-100 border-violet-300/50',
    sealGlow: 'shadow-[0_4px_18px_rgba(124,58,237,0.45)]',
    accentText: 'text-violet-300',
    letterGlow: 'from-violet-500/10',
  },
  vino: {
    surface: 'from-[#2F1320] via-[#220F18] to-[#160A10]',
    flap: 'from-[#471B2F] to-[#311220]',
    border: 'border-rose-400/25 hover:border-rose-300/55',
    seal: 'bg-[#9F1239] text-rose-100 border-rose-300/45',
    sealGlow: 'shadow-[0_4px_18px_rgba(159,18,57,0.48)]',
    accentText: 'text-rose-300',
    letterGlow: 'from-rose-500/10',
  },
  negro: {
    surface: 'from-[#1B1B24] via-[#14141C] to-[#0D0D13]',
    flap: 'from-[#272736] to-[#1A1A26]',
    border: 'border-white/15 hover:border-violet-400/50',
    seal: 'bg-[#4C1D95] text-purple-100 border-purple-300/40',
    sealGlow: 'shadow-[0_4px_18px_rgba(109,40,217,0.42)]',
    accentText: 'text-purple-300',
    letterGlow: 'from-purple-500/10',
  },
  rosado: {
    surface: 'from-[#311829] via-[#24121E] to-[#170C14]',
    flap: 'from-[#4A223C] to-[#34182A]',
    border: 'border-pink-400/25 hover:border-pink-300/55',
    seal: 'bg-[#BE185D] text-pink-100 border-pink-300/50',
    sealGlow: 'shadow-[0_4px_18px_rgba(190,24,93,0.42)]',
    accentText: 'text-pink-300',
    letterGlow: 'from-pink-500/10',
  },
};

const FLOATING_HEARTS = [
  { left: '12%', delay: '0ms', size: 16 },
  { left: '26%', delay: '120ms', size: 20 },
  { left: '44%', delay: '60ms', size: 14 },
  { left: '62%', delay: '180ms', size: 22 },
  { left: '78%', delay: '90ms', size: 17 },
  { left: '88%', delay: '220ms', size: 15 },
];

export const NosotrosView: React.FC = () => {
  const { user } = useAuth();
  const { nosotrosItems, notify } = useData();
  const uid = user?.uid ?? null;

  const [tab, setTab] = useState<NosotrosTab>('sobres');
  const [activeEnvelope, setActiveEnvelope] = useState<PreloadedEnvelope | null>(null);
  const [activeLetterIdx, setActiveLetterIdx] = useState(0);
  const [burstKey, setBurstKey] = useState(0);
  const [showWhisper, setShowWhisper] = useState(true);
  const recentRandomRef = useRef<string[]>([]);

  // Derive persisted state from Firestore nosotrosItems (offline-capable via IndexedDB cache!)
  const { openedSet, favoriteSet, couponRedeemedMap, lastReadId, savedDailyId, savedDailyDate } =
    useMemo(() => {
      const opened = new Set<string>();
      const favs = new Set<string>();
      const coupons = new Map<string, boolean>();
      let lastId = '';
      let dailyId = '';
      let dailyDate = '';

      for (const item of nosotrosItems) {
        if (item.id.startsWith('ltr_') && item.envelopeKey) {
          opened.add(item.envelopeKey);
          if (item.redeemed) favs.add(item.envelopeKey);
        } else if (item.id.startsWith('cpn_') && !item.id.startsWith('cpn_prop_') && item.envelopeKey) {
          const isRedeemed =
            item.content === 'canjeado' ||
            (item.content !== 'apartado' && item.content !== 'disponible' && Boolean(item.redeemed));
          coupons.set(item.envelopeKey, isRedeemed);
        } else if (item.id === 'nos_prefs') {
          if (item.title && item.title !== 'ninguna') lastId = item.title;
          if (item.content) dailyId = item.content;
          if (item.date) dailyDate = item.date;
        }
      }
      return {
        openedSet: opened,
        favoriteSet: favs,
        couponRedeemedMap: coupons,
        lastReadId: lastId,
        savedDailyId: dailyId,
        savedDailyDate: dailyDate,
      };
    }, [nosotrosItems]);

  const todayMX = getTodayMX();

  // Deterministic non-repeating daily letter
  const dailyLetter: FlattenedLetter = useMemo(() => {
    if (savedDailyDate === todayMX && savedDailyId) {
      const match = ALL_LETTERS.find((x) => x.letter.id === savedDailyId);
      if (match) return match;
    }
    const dayNum = Math.floor(Date.parse(`${todayMX}T12:00:00Z`) / 86400000);
    const idx = Math.abs((dayNum * 7 + 3) % ALL_LETTERS.length);
    return ALL_LETTERS[idx];
  }, [savedDailyDate, savedDailyId, todayMX]);

  const whisperText = useMemo(() => {
    const seed = Math.floor(Date.now() / (1000 * 60 * 30));
    return SUBTLE_WHISPERS[seed % SUBTLE_WHISPERS.length];
  }, []);

  const favoriteLetters = useMemo(
    () => ALL_LETTERS.filter((x) => favoriteSet.has(x.letter.id)),
    [favoriteSet]
  );

  const redeemedCount = useMemo(() => {
    let n = 0;
    for (const c of ALL_COUPONS_WITH_SPECIAL) {
      if (couponRedeemedMap.get(c.id)) n++;
    }
    return n;
  }, [couponRedeemedMap]);

  const lastReadEntry = useMemo(
    () => (lastReadId ? ALL_LETTERS.find((x) => x.letter.id === lastReadId) || null : null),
    [lastReadId]
  );

  // Firestore persistence helpers using existing nosotrosItems rules (zero schema/rules changes)
  const persistLetterState = async (letterId: string, isFavorite: boolean) => {
    if (!uid) return;
    const docId = `ltr_${letterId}`;
    const path = `users/${uid}/nosotrosItems/${docId}`;
    try {
      await setDoc(doc(db, path), {
        ownerId: uid,
        kind: 'carta',
        envelopeKey: letterId.slice(0, 40),
        title: 'estado',
        content: 'abierta',
        date: todayMX,
        redeemed: isFavorite,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const persistPrefs = async (newLastReadId: string, newDailyId?: string) => {
    if (!uid) return;
    const path = `users/${uid}/nosotrosItems/nos_prefs`;
    try {
      await setDoc(doc(db, path), {
        ownerId: uid,
        kind: 'sobre',
        envelopeKey: 'prefs',
        title: (newLastReadId || 'ninguna').slice(0, 160),
        content: (newDailyId || dailyLetter.letter.id).slice(0, 400),
        date: todayMX,
        redeemed: false,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const openLetter = (envelope: PreloadedEnvelope, letterIdx = 0) => {
    setActiveEnvelope(envelope);
    setActiveLetterIdx(letterIdx);
    setBurstKey((k) => k + 1);
    const letter = envelope.letters[letterIdx];
    if (letter) {
      const alreadyFav = favoriteSet.has(letter.id);
      if (!openedSet.has(letter.id)) {
        persistLetterState(letter.id, alreadyFav).catch(() => {});
      }
      persistPrefs(letter.id, dailyLetter.letter.id).catch(() => {});
    }
  };

  const handleToggleFavorite = async (letterId: string) => {
    const nextFav = !favoriteSet.has(letterId);
    try {
      await persistLetterState(letterId, nextFav);
      notify(nextFav ? 'success' : 'info', nextFav ? 'Guardada en tus favoritas ❤️' : 'Quitada de favoritas');
    } catch {
      notify('error', 'No se pudo guardar favorita. Revisa tu conexión.');
    }
  };

  // Non-repeating random surprise letter
  const handleSurpriseMe = () => {
    const recent = recentRandomRef.current;
    const unreadCandidates = ALL_LETTERS.filter(
      (x) => !openedSet.has(x.letter.id) && !recent.includes(x.letter.id)
    );
    const nonRecentCandidates = ALL_LETTERS.filter((x) => !recent.includes(x.letter.id));
    const pool =
      unreadCandidates.length > 0
        ? unreadCandidates
        : nonRecentCandidates.length > 0
          ? nonRecentCandidates
          : ALL_LETTERS;

    const pick = pool[Math.floor(Math.random() * pool.length)];
    recentRandomRef.current = [...recent.slice(-8), pick.letter.id];
    openLetter(pick.envelope, pick.letterIndex);
  };

  // Close modal with Escape
  useEffect(() => {
    if (!activeEnvelope) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveEnvelope(null);
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [activeEnvelope]);

  const currentLetter = activeEnvelope?.letters[activeLetterIdx] || null;
  const currentTheme = activeEnvelope ? THEME_STYLES[activeEnvelope.theme] : THEME_STYLES.morado;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Subtle non-blocking romantic whisper */}
      {showWhisper && (
        <div className="rounded-2xl bg-gradient-to-r from-[#211329]/90 via-[#191224]/90 to-[#14111D]/90 border border-rose-400/20 px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Heart className="w-4 h-4 text-rose-400 shrink-0 fill-rose-400/30" />
            <p className="text-xs sm:text-sm text-rose-100/90 leading-snug">{whisperText}</p>
          </div>
          <button
            type="button"
            onClick={() => setShowWhisper(false)}
            aria-label="Ocultar mensaje"
            className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-rose-200/60 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Hero Header */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1E132B] via-[#14111E] to-[#1D0F19] border border-white/10 p-6 sm:p-8">
        <div className="absolute -top-16 -right-12 w-56 h-56 rounded-full bg-rose-500/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -left-10 w-64 h-64 rounded-full bg-violet-500/12 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-xl">
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
              NOSOTROS <span aria-label="corazón">❤️</span>
            </h1>
            <p className="mt-2 text-base sm:text-lg text-rose-100/90 font-medium leading-relaxed">
              Un pedacito de mí, para cuando lo necesites.
            </p>
            <p className="mt-3 text-xs text-[#B4B0C8] tabular-nums">
              {PRELOADED_ENVELOPES.length} sobres · {ALL_LETTERS.length} cartas disponibles · {openedSet.size} abiertas · {favoriteSet.size} favoritas · {redeemedCount}/{ALL_COUPONS_WITH_SPECIAL.length} regalos canjeados
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleSurpriseMe}
              className="min-h-[46px] px-5 rounded-xl bg-gradient-to-r from-violet-600 to-rose-600 hover:from-violet-500 hover:to-rose-500 text-sm font-semibold text-white flex items-center gap-2 transition-transform active:scale-[0.98] cursor-pointer shadow-[0_6px_22px_rgba(139,92,246,0.3)]"
            >
              <Shuffle className="w-4 h-4" />
              Sorpréndeme
            </button>
            {lastReadEntry && (
              <button
                type="button"
                onClick={() => openLetter(lastReadEntry.envelope, lastReadEntry.letterIndex)}
                className="min-h-[46px] px-4 rounded-xl bg-white/8 hover:bg-white/14 border border-white/10 text-xs sm:text-sm font-medium text-[#E4E4EC] flex items-center gap-2 cursor-pointer"
              >
                <MailOpen className="w-4 h-4 text-rose-300" />
                Última leída
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Navigation Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'sobres', label: 'Sobres' },
            { id: 'hoy', label: 'Carta del día' },
            { id: 'favoritas', label: `Favoritas (${favoriteSet.size})` },
            { id: 'regalos', label: 'Cositas para ti 🎁' },
          ] as { id: NosotrosTab; label: string }[]
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              tab === item.id
                ? 'bg-gradient-to-r from-violet-600 to-rose-700 text-white'
                : 'bg-[#12121A] text-[#A1A1B5] border border-white/8 hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* 1. Interactive Envelope Library */}
      {tab === 'sobres' && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {PRELOADED_ENVELOPES.map((env) => {
            const st = THEME_STYLES[env.theme];
            const readCount = env.letters.filter((l) => openedSet.has(l.id)).length;
            const favCount = env.letters.filter((l) => favoriteSet.has(l.id)).length;

            return (
              <button
                key={env.id}
                type="button"
                onClick={() => openLetter(env, 0)}
                className={`group relative overflow-hidden text-left rounded-2xl bg-gradient-to-br ${st.surface} border ${st.border} p-5 pt-14 transition-all duration-200 hover:-translate-y-1 cursor-pointer min-h-[205px] flex flex-col justify-between`}
              >
                {/* Decorative envelope flap triangle */}
                <div
                  aria-hidden="true"
                  className={`absolute inset-x-0 top-0 h-16 bg-gradient-to-b ${st.flap} opacity-95 border-b border-white/8`}
                  style={{ clipPath: 'polygon(0 0, 100% 0, 50% 88%)' }}
                />

                {/* Wax seal */}
                <div
                  aria-hidden="true"
                  className={`absolute top-8 left-1/2 -translate-x-1/2 w-11 h-11 rounded-full border ${st.seal} ${st.sealGlow} flex items-center justify-center transition-transform duration-200 group-hover:scale-110`}
                >
                  <Heart className="w-4 h-4 fill-current" />
                </div>

                <div className="relative z-10 mt-3">
                  <div className="flex items-center justify-between text-[11px] text-[#B8B2C8]">
                    <span>Sobre {env.number}</span>
                    <span className="tabular-nums">
                      {env.letters.length} cartas
                      {readCount > 0 ? ` · ${readCount} leída${readCount > 1 ? 's' : ''}` : ''}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-lg font-semibold text-white leading-snug">
                    {env.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-[#C8C3D6] leading-relaxed">
                    {env.description}
                  </p>
                </div>

                <div className="relative z-10 mt-4 pt-3 border-t border-white/8 flex items-center justify-between text-xs">
                  <span className={`font-medium ${st.accentText} flex items-center gap-1`}>
                    Abrir sobre <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                  {favCount > 0 && (
                    <span className="text-rose-300 flex items-center gap-1 text-[11px]">
                      <Heart className="w-3 h-3 fill-rose-400 text-rose-400" />
                      {favCount}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </section>
      )}

      {/* 2. Daily Random Letter */}
      {tab === 'hoy' && (
        <section className="max-w-2xl mx-auto">
          <div className="rounded-3xl bg-gradient-to-br from-[#23152E] via-[#171222] to-[#1D101B] border border-rose-400/25 p-6 sm:p-8 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-2 text-xs font-medium text-rose-300">
                <Sparkles className="w-4 h-4" />
                <span>Tu carta de hoy</span>
              </div>
              <button
                type="button"
                onClick={handleSurpriseMe}
                className="min-h-[38px] px-3.5 rounded-xl bg-white/8 hover:bg-white/14 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" />
                Otra aleatoria
              </button>
            </div>

            <p className="text-xs text-[#B8B2C8]">
              {dailyLetter.envelope.title} · {dailyLetter.letter.label}
            </p>
            <div className="mt-4 rounded-2xl bg-[#0D0A14]/75 border border-white/8 p-5 sm:p-6">
              <p className="text-sm sm:text-[15px] text-[#F4F2F8] leading-[1.85] whitespace-pre-line font-normal">
                {dailyLetter.letter.body}
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => handleToggleFavorite(dailyLetter.letter.id)}
                className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                  favoriteSet.has(dailyLetter.letter.id)
                    ? 'bg-rose-600/25 border border-rose-400/40 text-rose-200'
                    : 'bg-white/8 hover:bg-white/14 text-[#E4E4EC]'
                }`}
              >
                <Heart className={`w-4 h-4 ${favoriteSet.has(dailyLetter.letter.id) ? 'fill-rose-400 text-rose-400' : ''}`} />
                {favoriteSet.has(dailyLetter.letter.id) ? 'Guardada en favoritas' : 'Marcar como favorita'}
              </button>
              <button
                type="button"
                onClick={() => openLetter(dailyLetter.envelope, dailyLetter.letterIndex)}
                className="min-h-[42px] px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white cursor-pointer"
              >
                Abrir en su sobre
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 3. Favorites */}
      {tab === 'favoritas' && (
        favoriteLetters.length === 0 ? (
          <div className="rounded-2xl bg-[#12121A] border border-white/8 p-10 text-center">
            <Heart className="w-8 h-8 text-rose-400/70 mx-auto mb-3" />
            <h3 className="font-display text-lg font-semibold text-white">Aún no marcas cartas como favoritas</h3>
            <p className="mt-1.5 text-sm text-[#A1A1B5] max-w-md mx-auto">
              Cuando abras una carta que te guste mucho, toca el corazón para guardarla aquí y volver a leerla cuando quieras.
            </p>
            <button
              type="button"
              onClick={() => setTab('sobres')}
              className="mt-5 min-h-[44px] px-5 rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white cursor-pointer"
            >
              Ver los 14 sobres
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {favoriteLetters.map((entry) => {
              const st = THEME_STYLES[entry.envelope.theme];
              return (
                <div
                  key={entry.letter.id}
                  className={`rounded-2xl bg-gradient-to-br ${st.surface} border ${st.border} p-5 flex flex-col justify-between gap-4`}
                >
                  <div>
                    <p className="text-xs text-rose-300 flex items-center gap-1.5">
                      <Heart className="w-3.5 h-3.5 fill-rose-400 text-rose-400" />
                      {entry.envelope.title} · {entry.letter.label}
                    </p>
                    <p className="mt-3 text-sm text-[#F4F2F8] leading-relaxed line-clamp-5 whitespace-pre-line">
                      {entry.letter.body}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/8">
                    <button
                      type="button"
                      onClick={() => openLetter(entry.envelope, entry.letterIndex)}
                      className="min-h-[38px] px-3.5 rounded-xl bg-white/10 hover:bg-white/16 text-xs font-semibold text-white cursor-pointer"
                    >
                      Leer completa
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleFavorite(entry.letter.id)}
                      className="text-xs text-[#B8B2C8] hover:text-rose-300 cursor-pointer"
                    >
                      Quitar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* 4. Digital Coupons ("COSITAS PARA TI") */}
      {tab === 'regalos' && <CositasParaTiTab />}

      {/* Unfolding Letter Modal with Floating Hearts Animation */}
      {activeEnvelope && currentLetter && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveEnvelope(null);
          }}
          role="dialog"
          aria-modal="true"
          aria-label={activeEnvelope.title}
        >
          {/* Floating hearts burst on open */}
          <div key={burstKey} aria-hidden="true" className="fixed inset-0 pointer-events-none overflow-hidden z-[52]">
            {FLOATING_HEARTS.map((h, i) => (
              <Heart
                key={`${burstKey}_${i}`}
                className="absolute bottom-1/3 text-rose-400/80 fill-rose-400/60 animate-heart-float"
                style={{
                  left: h.left,
                  width: h.size,
                  height: h.size,
                  animationDelay: h.delay,
                }}
              />
            ))}
          </div>

          <div
            className={`relative z-[53] w-full max-w-xl max-h-[92vh] sm:max-h-[86vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-gradient-to-b ${currentTheme.surface} border ${currentTheme.border} shadow-2xl animate-letter-unfold overflow-hidden`}
          >
            {/* Header */}
            <div className="px-5 pt-5 pb-4 border-b border-white/10 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className={`text-xs font-medium ${currentTheme.accentText}`}>
                  Sobre {activeEnvelope.number} · {activeEnvelope.letters.length} cartas
                </p>
                <h2 className="mt-0.5 font-display text-xl font-bold text-white leading-snug">
                  {activeEnvelope.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveEnvelope(null)}
                aria-label="Cerrar carta"
                className="min-w-[40px] min-h-[40px] -mr-1.5 flex items-center justify-center rounded-xl text-[#C8C3D6] hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Letter Switcher inside envelope */}
            {activeEnvelope.letters.length > 1 && (
              <div className="px-5 pt-3">
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-black/30 border border-white/8">
                  {activeEnvelope.letters.map((ltr, idx) => (
                    <button
                      key={ltr.id}
                      type="button"
                      onClick={() => {
                        setActiveLetterIdx(idx);
                        setBurstKey((k) => k + 1);
                        if (!openedSet.has(ltr.id)) {
                          persistLetterState(ltr.id, favoriteSet.has(ltr.id)).catch(() => {});
                        }
                        persistPrefs(ltr.id, dailyLetter.letter.id).catch(() => {});
                      }}
                      className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        activeLetterIdx === idx
                          ? 'bg-white/15 text-white'
                          : 'text-[#A1A1B5] hover:text-white'
                      }`}
                    >
                      {ltr.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Unfolded Letter Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5">
              <div
                key={currentLetter.id}
                className={`rounded-2xl bg-gradient-to-b ${currentTheme.letterGlow} to-[#0C0913]/90 bg-[#0D0A14]/88 border border-white/10 p-6 sm:p-7 animate-fade-in`}
              >
                <p className="text-[15px] sm:text-base text-[#F5F2FA] leading-[1.85] whitespace-pre-line">
                  {currentLetter.body}
                </p>
                <div className="mt-6 pt-4 border-t border-white/8 flex items-center justify-between text-xs text-rose-200/80">
                  <span>Guardada con cariño para ti</span>
                  <Heart className="w-4 h-4 fill-rose-400/50 text-rose-300" />
                </div>
              </div>
            </div>

            {/* Actions Footer */}
            <div className="px-5 py-4 pb-7 sm:pb-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2.5 bg-black/25">
              <button
                type="button"
                onClick={() => handleToggleFavorite(currentLetter.id)}
                className={`min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                  favoriteSet.has(currentLetter.id)
                    ? 'bg-rose-600/30 border border-rose-400/45 text-rose-100'
                    : 'bg-white/8 hover:bg-white/14 text-white'
                }`}
              >
                <Heart className={`w-4 h-4 ${favoriteSet.has(currentLetter.id) ? 'fill-rose-400 text-rose-400' : ''}`} />
                {favoriteSet.has(currentLetter.id) ? 'Favorita' : 'Marcar favorita'}
              </button>

              <button
                type="button"
                onClick={() => setActiveEnvelope(null)}
                className="min-h-[44px] px-5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs sm:text-sm font-semibold text-white cursor-pointer"
              >
                Cerrar carta
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
