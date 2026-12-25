import React, { useRef, useState } from 'react';
import {
  Cloud,
  CloudOff,
  Download,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import {
  ConfirmDialog,
  FieldLabel,
  inputClass,
  PWAInstallButton,
} from '../components/ui/Primitives';

export const CuentaView: React.FC = () => {
  const { user, logout, resendVerification } = useAuth();
  const {
    profile,
    syncState,
    lastError,
    transactions,
    receivables,
    debts,
    budgets,
    savingsGoals,
    goals,
    tasks,
    workTrips,
    journalEntries,
    games,
    nosotrosItems,
    updateUserProfile,
    exportBackup,
    importBackup,
    notify,
  } = useData();

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [savingName, setSavingName] = useState(false);
  const [pendingJson, setPendingJson] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const totalDocs =
    transactions.length +
    receivables.length +
    debts.length +
    budgets.length +
    savingsGoals.length +
    goals.length +
    tasks.length +
    workTrips.length +
    journalEntries.length +
    games.length +
    nosotrosItems.length;

  const syncLabel =
    syncState === 'synced'
      ? 'Sincronizado en la nube'
      : syncState === 'pending'
        ? 'Guardando cambios en la nube...'
        : syncState === 'offline'
          ? 'Modo sin conexión (caché local activo)'
          : syncState === 'error'
            ? 'Error de sincronización'
            : 'Conectando...';

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSavingName(true);
    try {
      await updateUserProfile({ displayName: displayName.trim() });
    } finally {
      setSavingName(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      setPendingJson(text);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Cuenta, privacidad y respaldos</h1>
        <p className="text-xs text-[#A1A1B5] mt-0.5">
          Control real de tu sesión, sincronización en la nube y copias de seguridad.
        </p>
      </div>

      {/* Sync & Privacy Status */}
      <div className="rounded-2xl bg-[#12121A] border border-white/8 p-5 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            {syncState === 'offline' || syncState === 'error' ? (
              <CloudOff className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            ) : syncState === 'pending' ? (
              <RefreshCw className="w-5 h-5 text-violet-300 animate-spin shrink-0 mt-0.5" />
            ) : (
              <Cloud className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            )}
            <div>
              <h3 className="font-display text-base font-semibold text-white">{syncLabel}</h3>
              <p className="text-xs text-[#A1A1B5] mt-0.5">
                {totalDocs} registros personales almacenados bajo tu identificador único.
              </p>
              {lastError && <p className="mt-1.5 text-xs text-red-400">{lastError}</p>}
            </div>
          </div>
          <PWAInstallButton compact />
        </div>

        <div className="pt-3 border-t border-white/6 flex flex-wrap items-center justify-between gap-2 text-xs text-[#A1A1B5]">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-violet-400" />
            {user?.email || 'Cuenta privada'} · {user?.emailVerified ? 'Correo verificado' : 'Sin verificar'}
          </span>
          {!user?.emailVerified && user?.providerData.some((p) => p.providerId === 'password') && (
            <button
              type="button"
              onClick={async () => {
                await resendVerification();
                notify('info', 'Correo de verificación reenviado.');
              }}
              className="text-violet-300 hover:text-violet-200 cursor-pointer"
            >
              Reenviar verificación
            </button>
          )}
        </div>
      </div>

      {/* Profile */}
      <form onSubmit={handleSaveName} className="rounded-2xl bg-[#12121A] border border-white/8 p-5 space-y-4">
        <h3 className="font-display text-base font-semibold text-white">Perfil del propietario</h3>
        <div>
          <FieldLabel htmlFor="acc-name">Nombre visible en tu saludo</FieldLabel>
          <input
            id="acc-name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder={profile?.displayName || 'Tu nombre'}
            className={inputClass}
          />
        </div>
        <button
          type="submit"
          disabled={savingName}
          className="min-h-[44px] px-5 rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white cursor-pointer"
        >
          {savingName ? 'Guardando...' : 'Guardar nombre'}
        </button>
      </form>

      {/* Backup & Restore */}
      <div className="rounded-2xl bg-[#12121A] border border-white/8 p-5 space-y-4">
        <div>
          <h3 className="font-display text-base font-semibold text-white">Copias de seguridad</h3>
          <p className="text-xs text-[#A1A1B5] mt-1 leading-relaxed">
            Descarga un archivo JSON con todos tus datos reales para resguardarlos localmente o restaurarlos cuando lo necesites.
          </p>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={exportBackup}
            className="min-h-[44px] px-5 rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Descargar respaldo JSON
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="min-h-[44px] px-5 rounded-xl bg-white/8 hover:bg-white/12 text-sm font-medium text-white flex items-center gap-2 cursor-pointer"
          >
            <Upload className="w-4 h-4 text-violet-300" />
            Importar respaldo
          </button>
        </div>
      </div>

      {/* Sign out */}
      <div className="rounded-2xl bg-[#12121A] border border-white/8 p-5 flex items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-semibold text-white">Sesión actual</h3>
          <p className="text-xs text-[#A1A1B5] mt-0.5">
            Tu sesión permanece abierta en este dispositivo hasta que decidas cerrarla.
          </p>
        </div>
        <button
          type="button"
          onClick={() => logout()}
          className="min-h-[44px] px-4 rounded-xl bg-red-500/12 hover:bg-red-500/20 border border-red-500/30 text-sm font-semibold text-red-300 flex items-center gap-2 cursor-pointer shrink-0"
        >
          <LogOut className="w-4 h-4" />
          Cerrar sesión
        </button>
      </div>

      <ConfirmDialog
        open={Boolean(pendingJson)}
        title="Confirmar restauración de respaldo"
        description="Importar este respaldo escribirá y actualizará los registros con el mismo identificador en tu cuenta en la nube. ¿Deseas continuar?"
        confirmLabel="Sí, restaurar respaldo"
        busy={importing}
        onCancel={() => setPendingJson(null)}
        onConfirm={async () => {
          if (!pendingJson) return;
          setImporting(true);
          try {
            await importBackup(pendingJson);
            setPendingJson(null);
          } catch (err) {
            notify('error', err instanceof Error ? err.message : 'Error al importar respaldo.');
          } finally {
            setImporting(false);
          }
        }}
      />
    </div>
  );
};
