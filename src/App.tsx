/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthScreen } from './components/AuthScreen';
import { AppShell } from './components/AppShell';
import { InicioView } from './modules/InicioView';
import { FinanzasView } from './modules/FinanzasView';
import { MetasView } from './modules/MetasView';
import { TrabajoView } from './modules/TrabajoView';
import { BienestarView } from './modules/BienestarView';
import { GamingView } from './modules/GamingView';
import { NosotrosView } from './modules/NosotrosView';
import { CuentaView } from './modules/CuentaView';
import type { ModuleId } from './lib/types';

const AuthenticatedApp: React.FC = () => {
  const { user, authReady } = useAuth();
  const [activeModule, setActiveModule] = useState<ModuleId>('inicio');
  const [finanzasTab, setFinanzasTab] = useState<string | undefined>(undefined);
  const [finanzasKey, setFinanzasKey] = useState(0);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#09090D] flex flex-col items-center justify-center gap-3 text-[#A1A1B5]">
        <div className="w-8 h-8 rounded-full border-2 border-violet-500 border-t-transparent animate-spin" />
        <p className="font-display text-sm font-medium text-white">Cargando PUCHITO OS...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  const handleNavigate = (mod: ModuleId, subTab?: string) => {
    setActiveModule(mod);
    if (mod === 'finanzas') {
      setFinanzasTab(subTab);
      setFinanzasKey((k) => k + 1);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <DataProvider>
      <AppShell active={activeModule} onNavigate={handleNavigate}>
        {activeModule === 'inicio' && <InicioView onNavigate={handleNavigate} />}
        {activeModule === 'finanzas' && <FinanzasView key={finanzasKey} initialTab={finanzasTab} />}
        {activeModule === 'metas' && <MetasView />}
        {activeModule === 'trabajo' && <TrabajoView />}
        {activeModule === 'bienestar' && <BienestarView />}
        {activeModule === 'gaming' && <GamingView />}
        {activeModule === 'nosotros' && <NosotrosView />}
        {activeModule === 'cuenta' && <CuentaView />}
      </AppShell>
    </DataProvider>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AuthenticatedApp />
      </AuthProvider>
    </ErrorBoundary>
  );
}
