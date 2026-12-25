import React, { useMemo, useState } from 'react';
import { deleteDoc, doc, setDoc } from 'firebase/firestore';
import {
  Bookmark,
  CheckCircle2,
  Crown,
  Flame,
  Gamepad2,
  Gift,
  HeartHandshake,
  History,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Ticket,
  Trash2,
  Wine,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { formatDateMX, generateId, getTodayMX } from '../../lib/format';
import {
  ALL_COUPONS_WITH_SPECIAL,
  COUPON_CATEGORIES,
  CouponCategoryId,
  DIGITAL_COUPONS,
  DigitalCoupon,
  EnvelopeTheme,
  SPECIAL_COUPON,
} from '../../data/nosotrosContent';
import { SheetModal } from '../../components/ui/Primitives';

export type CouponStatus = 'disponible' | 'apartado' | 'canjeado';

interface CouponStateRecord {
  status: CouponStatus;
  date?: string;
}

interface ProposalRecord {
  id: string;
  text: string;
  date: string;
  agreed: boolean;
}

interface HistoryRecord {
  id: string;
  couponTitle: string;
  action: string;
  date: string;
}

const ACCENT_CARD: Record<EnvelopeTheme, string> = {
  morado: 'from-[#1F1534] via-[#151123] to-[#100D1A] border-violet-400/25 hover:border-violet-300/55',
  vino: 'from-[#2A121D] via-[#1D0F16] to-[#130A0F] border-rose-400/25 hover:border-rose-300/55',
  negro: 'from-[#1B1B24] via-[#13131B] to-[#0C0C12] border-white/14 hover:border-violet-400/50',
  rosado: 'from-[#2A1624] via-[#1D1019] to-[#130B11] border-pink-400/25 hover:border-pink-300/55',
};

const CATEGORY_ICONS: Record<CouponCategoryId, React.FC<{ className?: string }>> = {
  tu_mandas: Crown,
  privados: Flame,
  masajes: HeartHandshake,
  citas: Wine,
  gaming: Gamepad2,
  especial: Sparkles,
};

const STATUS_META: Record<CouponStatus, { label: string; className: string }> = {
  disponible: { label: 'Disponible', className: 'text-emerald-400' },
  apartado: { label: 'Apartado', className: 'text-amber-300' },
  canjeado: { label: 'Canjeado', className: 'text-violet-300' },
};

const CLAIM_HEARTS = [
  { left: '15%', delay: '0ms', size: 15 },
  { left: '34%', delay: '90ms', size: 19 },
  { left: '54%', delay: '40ms', size: 16 },
  { left: '72%', delay: '130ms', size: 20 },
  { left: '86%', delay: '70ms', size: 14 },
];

export const CositasParaTiTab: React.FC = () => {
  const { user } = useAuth();
  const { nosotrosItems, notify } = useData();
  const uid = user?.uid ?? null;
  const todayMX = getTodayMX();

  const [activeCategory, setActiveCategory] = useState<'todas' | CouponCategoryId | 'historial'>('todas');
  const [selectedCoupon, setSelectedCoupon] = useState<DigitalCoupon | null>(null);
  const [specialOpen, setSpecialOpen] = useState(false);
  const [proposalDraft, setProposalDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [celebrationMsg, setCelebrationMsg] = useState<string | null>(null);
  const [burstKey, setBurstKey] = useState(0);

  // Derive persisted state, history & custom proposals from Firestore nosotrosItems
  const { statusMap, historyList, proposals, stats } = useMemo(() => {
    const map = new Map<string, CouponStateRecord>();
    const hist: HistoryRecord[] = [];
    const props: ProposalRecord[] = [];

    for (const item of nosotrosItems) {
      if (item.id.startsWith('cpn_prop_')) {
        props.push({
          id: item.id,
          text: item.content,
          date: item.date || '',
          agreed: Boolean(item.redeemed),
        });
      } else if (item.id.startsWith('cph_')) {
        hist.push({
          id: item.id,
          couponTitle: item.title,
          action: item.content || (item.redeemed ? 'Canjeado' : 'Actualizado'),
          date: item.date || '',
        });
      } else if (item.id.startsWith('cpn_') && item.envelopeKey) {
        let status: CouponStatus = 'disponible';
        if (item.content === 'apartado') {
          status = 'apartado';
        } else if (item.content === 'canjeado' || item.redeemed === true) {
          status = 'canjeado';
        }
        map.set(item.envelopeKey, {
          status,
          date: item.date || '',
        });
      }
    }

    hist.sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id));
    props.sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id));

    let disponibles = 0;
    let apartados = 0;
    let canjeados = 0;
    for (const c of ALL_COUPONS_WITH_SPECIAL) {
      const st = map.get(c.id)?.status || 'disponible';
      if (st === 'disponible') disponibles++;
      else if (st === 'apartado') apartados++;
      else canjeados++;
    }

    return {
      statusMap: map,
      historyList: hist,
      proposals: props,
      stats: { disponibles, apartados, canjeados, total: ALL_COUPONS_WITH_SPECIAL.length },
    };
  }, [nosotrosItems]);

  const getStatus = (couponId: string): CouponStateRecord => {
    return statusMap.get(couponId) || { status: 'disponible', date: '' };
  };

  const triggerCelebration = (msg: string) => {
    setCelebrationMsg(msg);
    setBurstKey((k) => k + 1);
    window.setTimeout(() => {
      setCelebrationMsg((curr) => (curr === msg ? null : curr));
    }, 3600);
  };

  const setCouponStatus = async (coupon: DigitalCoupon, nextStatus: CouponStatus) => {
    if (!uid) {
      notify('error', 'Inicia sesión para guardar cambios.');
      return;
    }
    setBusy(true);
    const docId = `cpn_${coupon.id}`;
    const histId = `cph_${generateId('h').slice(0, 28)}`;
    const claimedDate = nextStatus === 'disponible' ? '' : todayMX;
    const actionLabel =
      nextStatus === 'canjeado'
        ? 'Canjeado'
        : nextStatus === 'apartado'
          ? 'Apartado'
          : 'Devuelto a disponible';

    try {
      await setDoc(doc(db, 'users', uid, 'nosotrosItems', docId), {
        ownerId: uid,
        kind: 'cupon',
        envelopeKey: coupon.id.slice(0, 40),
        title: coupon.title.slice(0, 160),
        content: nextStatus,
        date: claimedDate,
        redeemed: nextStatus === 'canjeado',
      });

      await setDoc(doc(db, 'users', uid, 'nosotrosItems', histId), {
        ownerId: uid,
        kind: 'cupon',
        envelopeKey: `hist_${coupon.id}`.slice(0, 40),
        title: coupon.title.slice(0, 160),
        content: actionLabel,
        date: todayMX,
        redeemed: nextStatus === 'canjeado',
      });

      if (nextStatus === 'canjeado') {
        triggerCelebration(coupon.claimMessage || `¡Reclamaste "${coupon.title}"!`);
        notify('success', `Cupón canjeado: ${coupon.title}`);
      } else if (nextStatus === 'apartado') {
        notify('info', `Cupón apartado: ${coupon.title}`);
      } else {
        notify('info', 'Cupón devuelto a disponible');
      }
      setSelectedCoupon(null);
    } catch (err) {
      notify('error', 'No se pudo actualizar el cupón. Revisa tu conexión.');
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}/nosotrosItems/${docId}`);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = proposalDraft.trim();
    if (!uid || !clean) {
      notify('warning', 'Escribe tu propuesta antes de guardarla.');
      return;
    }
    setBusy(true);
    const propId = `cpn_prop_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    try {
      await setDoc(doc(db, 'users', uid, 'nosotrosItems', propId), {
        ownerId: uid,
        kind: 'cupon',
        envelopeKey: 'prop_sin_reglas',
        title: 'Propuesta · Sin reglas (con acuerdos)',
        content: clean.slice(0, 4000),
        date: todayMX,
        redeemed: false,
      });
      setProposalDraft('');
      triggerCelebration('Propuesta guardada. Pendiente de que ambos estemos de acuerdo.');
      notify('success', 'Propuesta guardada en tu nube');
    } catch (err) {
      notify('error', 'No se pudo guardar tu propuesta.');
      handleFirestoreError(err, OperationType.CREATE, `users/${uid}/nosotrosItems/${propId}`);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleProposalAgreed = async (prop: ProposalRecord) => {
    if (!uid) return;
    setBusy(true);
    try {
      await setDoc(doc(db, 'users', uid, 'nosotrosItems', prop.id), {
        ownerId: uid,
        kind: 'cupon',
        envelopeKey: 'prop_sin_reglas',
        title: 'Propuesta · Sin reglas (con acuerdos)',
        content: prop.text.slice(0, 4000),
        date: prop.date || todayMX,
        redeemed: !prop.agreed,
      });
      notify('success', !prop.agreed ? 'Propuesta marcada como acordada' : 'Propuesta regresada a pendiente');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/nosotrosItems/${prop.id}`);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteProposal = async (propId: string) => {
    if (!uid) return;
    try {
      await deleteDoc(doc(db, 'users', uid, 'nosotrosItems', propId));
      notify('info', 'Propuesta eliminada');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}/nosotrosItems/${propId}`);
    }
  };

  const visibleCategories = useMemo(() => {
    if (activeCategory === 'todas') return COUPON_CATEGORIES;
    if (activeCategory === 'historial' || activeCategory === 'especial') return [];
    return COUPON_CATEGORIES.filter((c) => c.id === activeCategory);
  }, [activeCategory]);

  const specialState = getStatus(SPECIAL_COUPON.id);

  return (
    <section className="space-y-6 animate-fade-in">
      {/* Subtle floating celebration toast + hearts */}
      {celebrationMsg && (
        <div className="fixed inset-x-4 bottom-24 lg:bottom-8 sm:left-auto sm:right-8 sm:max-w-sm z-[60] pointer-events-none">
          <div key={burstKey} className="relative">
            {CLAIM_HEARTS.map((h, i) => (
              <Sparkles
                key={`${burstKey}_${i}`}
                className="absolute bottom-8 text-violet-300 animate-heart-float"
                style={{ left: h.left, width: h.size, height: h.size, animationDelay: h.delay }}
              />
            ))}
            <div className="rounded-2xl bg-[#1A1328]/95 backdrop-blur-md border border-violet-400/45 p-4 shadow-2xl animate-letter-unfold">
              <p className="text-xs font-medium text-violet-300 mb-0.5">¡Hecho!</p>
              <p className="text-sm text-white leading-snug">{celebrationMsg}</p>
            </div>
          </div>
        </div>
      )}

      {/* Header & stats */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2">
            <Gift className="w-5 h-5 text-violet-400" />
            COSITAS PARA TI 🎁
          </h2>
          <p className="text-xs text-[#A1A1B5] mt-1">
            Catálogo privado de experiencias para los dos. Sin caducidad y sin presiones.
          </p>
        </div>
        <p className="text-xs font-mono text-[#B8B2C8] tabular-nums">
          {stats.disponibles} disponibles · {stats.apartados} apartados · {stats.canjeados} canjeados
        </p>
      </div>

      {/* Consent Banner */}
      <div className="rounded-2xl bg-[#12121A] border border-white/8 px-4 py-3.5 flex items-start gap-3">
        <ShieldCheck className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
        <p className="text-xs text-[#B8B2C8] leading-relaxed">
          Todos los cupones son invitaciones, no obligaciones. En las experiencias íntimas ambos debemos estar de acuerdo, cualquiera puede pausar o cambiar el plan en cualquier momento y en las ataduras suaves siempre hay palabra de seguridad y límites acordados antes.
        </p>
      </div>

      {/* Featured Interactive Special Coupon */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#2C184A] via-[#1B112B] to-[#261120] border border-violet-400/40 p-6 sm:p-7 shadow-[0_12px_40px_rgba(124,58,237,0.18)]">
        <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-violet-500/20 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-violet-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Cupón especial interactivo · {STATUS_META[specialState.status].label}
              {specialState.date ? ` · ${formatDateMX(specialState.date)}` : ''}
            </p>
            <h3 className="mt-1.5 font-display text-xl sm:text-2xl font-bold text-white tracking-tight">
              {SPECIAL_COUPON.title}
            </h3>
            <p className="mt-2 text-sm text-[#E0D9F0] leading-relaxed">
              {SPECIAL_COUPON.description}
            </p>
            {proposals.length > 0 && (
              <p className="mt-2 text-xs text-violet-200 font-mono tabular-nums">
                {proposals.length} {proposals.length === 1 ? 'propuesta guardada' : 'propuestas guardadas'} ({proposals.filter((p) => !p.agreed).length} pendientes de acuerdo)
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSpecialOpen(true)}
              className="min-h-[46px] px-5 rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Abrir propuesta
            </button>
            <button
              type="button"
              onClick={() => setSelectedCoupon(SPECIAL_COUPON)}
              className="min-h-[46px] px-4 rounded-xl bg-white/10 hover:bg-white/16 text-xs font-semibold text-white cursor-pointer"
            >
              Ver estado
            </button>
          </div>
        </div>
      </div>

      {/* Category Filter Strip */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setActiveCategory('todas')}
          className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            activeCategory === 'todas'
              ? 'bg-violet-600 text-white'
              : 'bg-[#12121A] text-[#A1A1B5] border border-white/8 hover:text-white'
          }`}
        >
          Todas ({DIGITAL_COUPONS.length})
        </button>
        {COUPON_CATEGORIES.map((cat) => {
          const count = DIGITAL_COUPONS.filter((c) => c.category === cat.id).length;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeCategory === cat.id
                  ? 'bg-violet-600 text-white'
                  : 'bg-[#12121A] text-[#A1A1B5] border border-white/8 hover:text-white'
              }`}
            >
              {cat.title} ({count})
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setActiveCategory('historial')}
          className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer transition-colors ${
            activeCategory === 'historial'
              ? 'bg-violet-600 text-white'
              : 'bg-[#12121A] text-[#A1A1B5] border border-white/8 hover:text-white'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          Historial ({historyList.length})
        </button>
      </div>

      {/* Categorized Coupons Grid */}
      {activeCategory !== 'historial' && (
        <div className="space-y-8">
          {visibleCategories.map((cat) => {
            const CatIcon = CATEGORY_ICONS[cat.id];
            const items = DIGITAL_COUPONS.filter((c) => c.category === cat.id);
            return (
              <div key={cat.id} className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-violet-500/15 text-violet-300 flex items-center justify-center shrink-0 mt-0.5">
                    <CatIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-white">{cat.title}</h3>
                    <p className="text-xs text-[#A1A1B5]">{cat.subtitle}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {items.map((coupon) => {
                    const state = getStatus(coupon.id);
                    const meta = STATUS_META[state.status];

                    return (
                      <div
                        key={coupon.id}
                        onClick={() => setSelectedCoupon(coupon)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedCoupon(coupon);
                          }
                        }}
                        className={`group relative overflow-hidden rounded-2xl bg-gradient-to-br ${ACCENT_CARD[coupon.accent]} border p-5 flex flex-col justify-between gap-4 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer ${
                          state.status === 'canjeado' ? 'opacity-80' : 'opacity-100'
                        }`}
                      >
                        {/* Ticket notches */}
                        <div aria-hidden="true" className="w-4 h-4 rounded-full bg-[#09090D] absolute -left-2 top-1/2 -translate-y-1/2" />
                        <div aria-hidden="true" className="w-4 h-4 rounded-full bg-[#09090D] absolute -right-2 top-1/2 -translate-y-1/2" />

                        <div className="pl-1">
                          <div className="flex items-center justify-between gap-2 text-[11px] font-medium">
                            <span className="text-[#B8B2C8] flex items-center gap-1.5">
                              <Ticket className="w-3.5 h-3.5 text-violet-400" />
                              Cupón
                            </span>
                            <span className={meta.className}>{meta.label}</span>
                          </div>
                          <h4 className="mt-2 font-display text-base font-bold text-white leading-snug">
                            {coupon.title}
                          </h4>
                          <p className="mt-1.5 text-xs text-[#D4D0E2] leading-relaxed">
                            {coupon.description}
                          </p>
                        </div>

                        <div className="pl-1 pt-3 border-t border-dashed border-white/12 flex items-center justify-between gap-2">
                          <span className="text-[11px] text-[#8E89A3] font-mono tabular-nums">
                            {state.date ? formatDateMX(state.date) : 'Sin caducidad'}
                          </span>
                          <span className="text-xs font-semibold text-violet-300 group-hover:text-violet-200">
                            {state.status === 'disponible'
                              ? 'Reclamar'
                              : state.status === 'apartado'
                                ? 'Gestionar'
                                : 'Ver / repetir'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* History View */}
      {activeCategory === 'historial' && (
        <div className="rounded-2xl bg-[#12121A] border border-white/8 overflow-hidden">
          <div className="px-5 py-4 border-b border-white/8">
            <h3 className="font-display text-base font-semibold text-white">Historial de cupones</h3>
            <p className="text-xs text-[#A1A1B5] mt-0.5">
              Registro real de cupones apartados, canjeados o devueltos a disponible.
            </p>
          </div>
          {historyList.length === 0 ? (
            <p className="p-8 text-sm text-[#71718A] text-center">
              Aún no hay movimientos registrados. Cuando apartes o canjees un cupón aparecerá aquí.
            </p>
          ) : (
            <div className="divide-y divide-white/6">
              {historyList.map((h) => (
                <div key={h.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{h.couponTitle}</p>
                    <p className="text-xs text-[#A1A1B5]">{h.action}</p>
                  </div>
                  <span className="font-mono text-xs text-[#8E89A3] tabular-nums shrink-0">
                    {formatDateMX(h.date)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal: Coupon Detail & Manual Claim Confirmation (Opening NEVER auto-redeems) */}
      <SheetModal
        open={Boolean(selectedCoupon)}
        onClose={() => setSelectedCoupon(null)}
        title={selectedCoupon?.title || ''}
        subtitle={
          selectedCoupon
            ? `${
                selectedCoupon.isSpecial
                  ? 'Cupón especial interactivo'
                  : COUPON_CATEGORIES.find((c) => c.id === selectedCoupon.category)?.title || ''
              } · ${STATUS_META[getStatus(selectedCoupon.id).status].label}`
            : undefined
        }
        maxWidthClass="max-w-md"
      >
        {selectedCoupon && (() => {
          const st = getStatus(selectedCoupon.id);
          return (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#0D0A14] border border-white/10 p-5">
                <p className="text-sm text-[#F4F2F8] leading-relaxed">{selectedCoupon.description}</p>
                {st.date && (
                  <p className="mt-3 text-xs text-[#A1A1B5] font-mono tabular-nums">
                    Último movimiento: {formatDateMX(st.date)}
                  </p>
                )}
              </div>

              {selectedCoupon.requiresSafeWord && (
                <div className="rounded-xl bg-rose-500/10 border border-rose-400/25 p-3.5 text-xs text-rose-100 leading-relaxed">
                  <strong>Acuerdo previo:</strong> Antes de empezar elegimos una palabra de seguridad y definimos qué nos hace sentir cómodos. Cualquiera puede detener o cambiar el ritmo sin dar explicaciones.
                </div>
              )}

              {selectedCoupon.isIntimate && !selectedCoupon.requiresSafeWord && (
                <p className="text-xs text-[#A1A1B5] leading-relaxed">
                  Este cupón es una invitación para ambos: se disfruta únicamente si los dos estamos de acuerdo y con libertad total para pausar o cambiar el plan.
                </p>
              )}

              <div className="space-y-2.5 pt-1">
                {st.status !== 'canjeado' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setCouponStatus(selectedCoupon, 'canjeado')}
                    className="w-full min-h-[46px] rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {busy ? 'Guardando...' : 'Confirmar y canjear cupón'}
                  </button>
                )}

                {st.status === 'disponible' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setCouponStatus(selectedCoupon, 'apartado')}
                    className="w-full min-h-[44px] rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 text-sm font-semibold text-amber-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Bookmark className="w-4 h-4" />
                    Apartar para después
                  </button>
                )}

                {st.status !== 'disponible' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setCouponStatus(selectedCoupon, 'disponible')}
                    className="w-full min-h-[44px] rounded-xl bg-white/8 hover:bg-white/14 text-sm font-medium text-white flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Devolver a disponible
                  </button>
                )}
              </div>
            </div>
          );
        })()}
      </SheetModal>

      {/* Modal: Special Interactive Proposal Coupon */}
      <SheetModal
        open={specialOpen}
        onClose={() => setSpecialOpen(false)}
        title="EL CUPÓN SIN REGLAS (PERO CON ACUERDOS)"
        subtitle="Escribe cualquier experiencia, cita, capricho o fantasía para que ambos la platiquemos."
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-5">
          <form onSubmit={handleSaveProposal} className="space-y-3">
            <label htmlFor="prop-text" className="block text-xs font-medium text-[#B8B2C8]">
              Tu propuesta
            </label>
            <textarea
              id="prop-text"
              rows={4}
              maxLength={4000}
              required
              value={proposalDraft}
              onChange={(e) => setProposalDraft(e.target.value)}
              placeholder="Ej. Una noche sin celulares en un lugar tranquilo, probar algo nuevo que ambos acordemos, una escapadita de fin de semana..."
              className="w-full rounded-xl bg-[#0D0A14] border border-white/12 px-3.5 py-3 text-sm text-[#F4F4F6] placeholder:text-[#71718A] focus:border-violet-500 focus:outline-none"
            />
            <p className="text-[11px] text-[#8E89A3] leading-relaxed">
              Tu propuesta queda guardada como pendiente hasta que ambos estemos de acuerdo. Sin presión y con libertad para ajustarla.
            </p>
            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[46px] rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white cursor-pointer disabled:opacity-50"
            >
              {busy ? 'Guardando...' : 'Guardar propuesta'}
            </button>
          </form>

          {/* Saved Proposals */}
          <div className="pt-4 border-t border-white/10 space-y-3">
            <h4 className="font-display text-sm font-semibold text-white">
              Propuestas guardadas ({proposals.length})
            </h4>
            {proposals.length === 0 ? (
              <p className="text-xs text-[#71718A]">
                Todavía no hay propuestas guardadas. Escribe la primera cuando se te ocurra algo divertido o atrevido.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {proposals.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl bg-[#0D0A14] border border-white/10 p-3.5 space-y-2.5"
                  >
                    <p className="text-sm text-[#F4F2F8] leading-relaxed whitespace-pre-line">{p.text}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/6">
                      <span className="text-[11px] font-medium text-[#A1A1B5]">
                        {p.date ? `${formatDateMX(p.date)} · ` : ''}
                        <span className={p.agreed ? 'text-emerald-400' : 'text-amber-300'}>
                          {p.agreed ? 'Acordada por ambos' : 'Pendiente de acuerdo'}
                        </span>
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleProposalAgreed(p)}
                          className="min-h-[32px] px-2.5 rounded-lg bg-white/8 hover:bg-white/14 text-[11px] font-semibold text-white cursor-pointer"
                        >
                          {p.agreed ? 'Marcar pendiente' : 'Marcar acordada'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProposal(p.id)}
                          aria-label="Eliminar propuesta"
                          className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-[#71718A] hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </SheetModal>
    </section>
  );
};
