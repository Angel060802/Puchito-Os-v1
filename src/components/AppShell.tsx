import React, { useState } from 'react';
import {
  Briefcase,
  Cloud,
  CloudOff,
  Compass,
  Gamepad2,
  Heart,
  Home,
  Menu,
  RefreshCw,
  Settings,
  Target,
  Wallet,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { computeLevelFromXp, ModuleId } from '../lib/types';
import { PWAInstallButton, SheetModal, ToastStack } from './ui/Primitives';

interface NavItem {
  id: ModuleId;
  label: string;
  icon: React.FC<{ className?: string }>;
}

const PRIMARY_NAV: NavItem[] = [
  { id: 'inicio', label: 'Inicio', icon: Home },
  { id: 'finanzas', label: 'Finanzas', icon: Wallet },
  { id: 'metas', label: 'Metas', icon: Target },
  { id: 'trabajo', label: 'Trabajo', icon: Briefcase },
];

const SECONDARY_NAV: NavItem[] = [
  { id: 'bienestar', label: 'Bienestar', icon: Compass },
  { id: 'gaming', label: 'Gaming', icon: Gamepad2 },
  { id: 'nosotros', label: 'Nosotros', icon: Heart },
];

const ALL_NAV: NavItem[] = [...PRIMARY_NAV, ...SECONDARY_NAV];

interface Props {
  active: ModuleId;
  onNavigate: (module: ModuleId, subTab?: string) => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<Props> = ({ active, onNavigate, children }) => {
  const { profile, syncState, toasts, dismissToast } = useData();
  const [moreOpen, setMoreOpen] = useState(false);

  const levelInfo = computeLevelFromXp(profile?.xp ?? 0);

  const SyncIcon = () => {
    if (syncState === 'offline' || syncState === 'error') {
      return <CloudOff className="w-4 h-4 text-amber-400" />;
    }
    if (syncState === 'pending' || syncState === 'loading') {
      return <RefreshCw className="w-4 h-4 text-violet-300 animate-spin" />;
    }
    return <Cloud className="w-4 h-4 text-emerald-400" />;
  };

  const syncText =
    syncState === 'synced'
      ? 'Sincronizado'
      : syncState === 'pending'
        ? 'Guardando...'
        : syncState === 'offline'
          ? 'Sin conexión'
          : syncState === 'error'
            ? 'Error'
            : 'Conectando';

  const handleSelect = (mod: ModuleId) => {
    onNavigate(mod);
    setMoreOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#09090D] text-[#F4F4F6] flex">
      {/* Desktop / iPad Landscape Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 border-r border-white/8 bg-[#0C0C12] sticky top-0 h-screen">
        <div className="px-6 py-5 border-b border-white/6">
          <span className="font-display text-xl font-bold tracking-tight text-white">
            PUCHITO OS
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Navegación principal">
          {ALL_NAV.map((item) => {
            const Icon = item.icon;
            const isActive = active === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-violet-600/20 text-white'
                    : 'text-[#A1A1B5] hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-violet-300' : 'text-[#71718A]'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom sidebar section */}
        <div className="p-4 border-t border-white/6 space-y-3">
          <div className="rounded-xl bg-[#12121A] border border-white/8 p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-white">Nivel {levelInfo.level}</span>
              <span className="font-mono text-violet-300 tabular-nums">{profile?.xp ?? 0} XP</span>
            </div>
            <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full rounded-full bg-violet-500" style={{ width: `${levelInfo.progressPct}%` }} />
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleSelect('cuenta')}
            className={`w-full min-h-[42px] px-3 rounded-xl flex items-center justify-between text-xs font-medium transition-colors cursor-pointer ${
              active === 'cuenta' ? 'bg-violet-600/20 text-white' : 'text-[#A1A1B5] hover:text-white hover:bg-white/5'
            }`}
          >
            <span className="flex items-center gap-2">
              <Settings className="w-4 h-4" />
              Cuenta y respaldos
            </span>
            <SyncIcon />
          </button>

          <PWAInstallButton compact />
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-30 h-[52px] pt-safe bg-[#09090D]/90 backdrop-blur-md border-b border-white/8 px-4 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => handleSelect('inicio')}
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            PUCHITO OS
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleSelect('cuenta')}
              aria-label={`Estado: ${syncText}. Abrir cuenta y respaldos`}
              className="min-h-[36px] px-2.5 rounded-xl bg-white/5 hover:bg-white/10 flex items-center gap-1.5 text-[11px] font-medium text-[#D4D4E0] cursor-pointer whitespace-nowrap shrink-0"
            >
              <SyncIcon />
              <span>{syncText}</span>
            </button>
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-24 lg:pb-10">
          {syncState === 'offline' && (
            <div className="mb-4 rounded-xl bg-amber-500/12 border border-amber-500/30 px-4 py-2.5 text-xs text-amber-200 flex items-center gap-2">
              <CloudOff className="w-4 h-4 shrink-0" />
              <span>Sin conexión a internet. Estás viendo tus datos guardados localmente; los cambios se sincronizarán al volver la red.</span>
            </div>
          )}
          {children}
        </main>

        {/* Mobile Bottom Tab Bar (5 ergonomic slots) */}
        <nav
          aria-label="Navegación inferior"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0C0C12]/95 backdrop-blur-md border-t border-white/8 pb-safe"
        >
          <div className="grid grid-cols-5 h-[58px] items-center">
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              const isActive = active === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`flex flex-col items-center justify-center min-h-[44px] gap-1 cursor-pointer transition-colors ${
                    isActive ? 'text-violet-300' : 'text-[#71718A] hover:text-white'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[10px] font-medium leading-none">{item.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              className={`flex flex-col items-center justify-center min-h-[44px] gap-1 cursor-pointer transition-colors ${
                ['bienestar', 'gaming', 'nosotros', 'cuenta'].includes(active)
                  ? 'text-violet-300'
                  : 'text-[#71718A] hover:text-white'
              }`}
            >
              <Menu className="w-5 h-5" />
              <span className="text-[10px] font-medium leading-none">Más</span>
            </button>
          </div>
        </nav>
      </div>

      {/* Mobile "Más" Drawer */}
      <SheetModal
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        title="Todos los módulos"
        subtitle={`Nivel ${levelInfo.level} · ${profile?.xp ?? 0} XP · ${syncText}`}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-2">
          {SECONDARY_NAV.map((item) => {
            const Icon = item.icon;
            const isActive = active === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full min-h-[52px] px-4 rounded-xl flex items-center gap-3.5 text-sm font-medium transition-colors cursor-pointer ${
                  isActive ? 'bg-violet-600/20 text-white' : 'bg-[#0D0D14] border border-white/6 text-[#E4E4EC] hover:bg-white/6'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-violet-300' : 'text-violet-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => handleSelect('cuenta')}
            className={`w-full min-h-[52px] px-4 rounded-xl flex items-center justify-between text-sm font-medium transition-colors cursor-pointer ${
              active === 'cuenta' ? 'bg-violet-600/20 text-white' : 'bg-[#0D0D14] border border-white/6 text-[#E4E4EC] hover:bg-white/6'
            }`}
          >
            <span className="flex items-center gap-3.5">
              <Settings className="w-5 h-5 text-violet-400" />
              <span>Cuenta y respaldos</span>
            </span>
            <SyncIcon />
          </button>
        </div>
        <div className="mt-5 pt-4 border-t border-white/8 flex justify-center">
          <PWAInstallButton />
        </div>
      </SheetModal>

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};
