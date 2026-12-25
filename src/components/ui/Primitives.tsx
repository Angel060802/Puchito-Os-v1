import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Info,
  Share,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  text: string;
}

export const SheetModal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}> = ({ open, onClose, title, subtitle, children, maxWidthClass = 'max-w-lg' }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center bg-black/75 backdrop-blur-sm p-0 sm:p-4 animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`w-full ${maxWidthClass} max-h-[92vh] sm:max-h-[86vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#12121A] border border-white/10 shadow-2xl animate-slide-up`}
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1">
          <div className="w-10 h-1 rounded-full bg-white/15" />
        </div>
        <div className="flex items-start justify-between gap-4 px-5 pt-3 pb-4 sm:pt-5 border-b border-white/8">
          <div className="min-w-0">
            <h3 className="text-lg font-display font-semibold text-[#F4F4F6] truncate">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-[#A1A1B5]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="min-h-[40px] min-w-[40px] -mr-2 flex items-center justify-center rounded-xl text-[#A1A1B5] hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5 pb-8 sm:pb-6">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({
  open,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}) => {
  return (
    <SheetModal open={open} onClose={onCancel} title={title} maxWidthClass="max-w-md">
      <p className="text-sm text-[#D4D4E0] leading-relaxed">{description}</p>
      <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/6 hover:bg-white/10 text-sm font-medium text-[#E4E4EC] transition-colors cursor-pointer disabled:opacity-50"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className={`min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-colors cursor-pointer disabled:opacity-50 ${
            danger
              ? 'bg-red-600 hover:bg-red-500'
              : 'bg-violet-600 hover:bg-violet-500'
          }`}
        >
          {busy ? 'Procesando...' : confirmLabel}
        </button>
      </div>
    </SheetModal>
  );
};

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ icon, title, description, actionLabel, onAction }) => (
  <div className="flex flex-col items-center justify-center text-center py-10 px-6 rounded-2xl bg-[#12121A] border border-white/8">
    <div className="w-12 h-12 rounded-2xl bg-violet-500/12 text-violet-300 flex items-center justify-center mb-4">
      {icon}
    </div>
    <h4 className="text-base font-display font-semibold text-[#F4F4F6]">{title}</h4>
    <p className="mt-1.5 text-sm text-[#A1A1B5] max-w-sm leading-relaxed">{description}</p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-5 min-h-[44px] px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white transition-colors cursor-pointer"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const ToastStack: React.FC<{
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed top-4 right-4 left-4 sm:left-auto sm:w-96 z-[60] flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => {
        const icon =
          t.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : t.type === 'error' ? (
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
          ) : t.type === 'warning' ? (
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          ) : (
            <Info className="w-4 h-4 text-violet-300 shrink-0" />
          );
        const border =
          t.type === 'success'
            ? 'border-emerald-500/30'
            : t.type === 'error'
              ? 'border-red-500/30'
              : t.type === 'warning'
                ? 'border-amber-500/30'
                : 'border-violet-500/30';
        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl bg-[#181822]/95 backdrop-blur-md border ${border} shadow-2xl animate-slide-up`}
          >
            <div className="mt-0.5">{icon}</div>
            <p className="flex-1 text-sm text-[#F4F4F6] leading-snug">{t.text}</p>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="text-[#71718A] hover:text-white cursor-pointer"
              aria-label="Cerrar aviso"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`flex items-center justify-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          compact ? 'min-h-[40px] px-3 text-xs' : 'min-h-[44px] px-4 py-2.5 text-sm'
        }`}
      >
        <Download className="w-4 h-4" />
        <span>Instalar app</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={`flex items-center justify-center gap-2 rounded-xl bg-white/8 hover:bg-white/12 text-[#E4E4EC] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          compact ? 'min-h-[40px] px-3 text-xs' : 'min-h-[44px] px-4 py-2.5 text-sm'
        }`}
      >
        <Share className="w-4 h-4 text-violet-300" />
        <span>{isIOS ? 'Instalar en iPhone' : 'Instalar PWA'}</span>
      </button>
      <SheetModal
        open={showGuide}
        onClose={() => setShowGuide(false)}
        title="Instalar PUCHITO OS en iPhone"
        subtitle="Acceso directo en pantalla de inicio como app nativa"
        maxWidthClass="max-w-md"
      >
        <ol className="space-y-4 text-sm text-[#D4D4E0]">
          <li className="flex gap-3">
            <span className="w-6 h-6 rounded-full bg-violet-500/20 text-violet-300 font-mono text-xs flex items-center justify-center shrink-0">1</span>
            <span>Abre esta dirección en <strong className="text-white">Safari</strong> en tu iPhone o iPad.</span>
          </li>
          <li className="flex gap-3">
            <span className="w-6 h-6 rounded-full bg-violet-500/20 text-violet-300 font-mono text-xs flex items-center justify-center shrink-0">2</span>
            <span>Toca el botón <strong className="text-white">Compartir</strong> (el cuadro con flecha hacia arriba en la barra inferior).</span>
          </li>
          <li className="flex gap-3">
            <span className="w-6 h-6 rounded-full bg-violet-500/20 text-violet-300 font-mono text-xs flex items-center justify-center shrink-0">3</span>
            <span>Desplázate y elige <strong className="text-white">Agregar a inicio</strong>, luego confirma con <strong className="text-white">Agregar</strong>.</span>
          </li>
        </ol>
        <p className="mt-5 text-xs text-[#A1A1B5] leading-relaxed">
          Al abrirla desde tu pantalla de inicio se ejecutará a pantalla completa y conservará tu sesión y caché offline.
        </p>
        <button
          type="button"
          onClick={() => setShowGuide(false)}
          className="mt-5 w-full min-h-[44px] rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white cursor-pointer"
        >
          Entendido
        </button>
      </SheetModal>
    </>
  );
};

export const FieldLabel: React.FC<{ htmlFor?: string; children: React.ReactNode; optional?: boolean }> = ({
  htmlFor,
  children,
  optional = false,
}) => (
  <label htmlFor={htmlFor} className="block text-xs font-medium text-[#A1A1B5] mb-1.5">
    {children}
    {optional && <span className="text-[#71718A] font-normal ml-1">(opcional)</span>}
  </label>
);

export const inputClass =
  'w-full min-h-[44px] rounded-xl bg-[#0D0D14] border border-white/10 px-3.5 py-2.5 text-sm text-[#F4F4F6] placeholder:text-[#71718A] focus:border-violet-500 focus:outline-none transition-colors';

export const selectClass =
  'w-full min-h-[44px] rounded-xl bg-[#0D0D14] border border-white/10 px-3.5 py-2.5 text-sm text-[#F4F4F6] focus:border-violet-500 focus:outline-none transition-colors';
