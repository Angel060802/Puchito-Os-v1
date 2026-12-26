import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { FieldLabel, inputClass, PWAInstallButton } from './ui/Primitives';

const AUTH_BG = '/Puchito-Os-v1/src/assets/images/275dde77-660c-4ae3-a320-fb67800aa93f.jpeg';

type Mode = 'login' | 'register' | 'reset';

export const AuthScreen: React.FC = () => {
  const { loginWithEmail, registerWithEmail, loginWithGoogle, resetPassword } = useAuth();
  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!email.trim()) {
      setError('Ingresa tu correo electrónico.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        if (!password) {
          setError('Ingresa tu contraseña.');
          setBusy(false);
          return;
        }
        await loginWithEmail(email, password);
      } else if (mode === 'register') {
        if (!name.trim()) {
          setError('Ingresa tu nombre o apodo.');
          setBusy(false);
          return;
        }
        if (password.length < 6) {
          setError('La contraseña debe tener al menos 6 caracteres.');
          setBusy(false);
          return;
        }
        if (password !== confirmPassword) {
          setError('Las contraseñas no coinciden.');
          setBusy(false);
          return;
        }
        await registerWithEmail(name, email, password);
      } else {
        await resetPassword(email);
        setInfo('Te enviamos un correo para restablecer tu contraseña. Revisa tu bandeja y spam.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo completar la acción.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar con Google.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090D] text-[#F4F4F6] flex flex-col lg:grid lg:grid-cols-12">
      {/* Left luxury obsidian visual panel (desktop) */}
      <div className="relative hidden lg:flex lg:col-span-6 xl:col-span-7 overflow-hidden bg-[#0D0D14]">
        <img
          src={AUTH_BG}
          alt="Arquitectura oscura de obsidiana"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090D] via-[#09090D]/45 to-transparent" />
        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          <div>
            <span className="font-display text-2xl font-bold tracking-tight text-white">
              PUCHITO OS
            </span>
          </div>
          <div className="max-w-lg">
            <p className="text-xs font-medium text-violet-300 mb-3">
              Espacio personal privado
            </p>
            <h1 className="font-display text-4xl xl:text-5xl font-bold leading-tight text-white text-balance">
              Tu dinero, metas y bienestar en un solo lugar.
            </h1>
            <p className="mt-4 text-base text-[#D4D4E0] leading-relaxed">
              Diseñado para tu día a día en iPhone con sincronización privada en la nube, contabilidad precisa en pesos mexicanos y respaldo total de tu información.
            </p>
            <div className="mt-8 flex items-center gap-6 text-xs text-[#A1A1B5]">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-violet-400" />
                Acceso exclusivo por propietario
              </span>
              <span>MXN · DD/MM/AAAA</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right auth card */}
      <div className="flex-1 lg:col-span-6 xl:col-span-5 flex flex-col justify-center px-5 py-10 sm:px-10 relative">
        <div className="w-full max-w-md mx-auto">
          {/* Mobile brand mark */}
          <div className="flex items-center justify-between mb-8 lg:hidden">
            <div>
              <span className="font-display text-2xl font-bold tracking-tight text-white">
                PUCHITO OS
              </span>
              <p className="text-xs text-[#A1A1B5] mt-0.5">Espacio personal privado</p>
            </div>
            <PWAInstallButton compact />
          </div>

          <div className="rounded-2xl bg-[#12121A] border border-white/10 p-6 sm:p-8 shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-white">
              {mode === 'login'
                ? 'Iniciar sesión'
                : mode === 'register'
                  ? 'Crear cuenta personal'
                  : 'Recuperar contraseña'}
            </h2>
            <p className="mt-1.5 text-sm text-[#A1A1B5]">
              {mode === 'login'
                ? 'Accede a tu información privada sincronizada.'
                : mode === 'register'
                  ? 'Configura tu espacio privado. Solo tú podrás ver tus datos.'
                  : 'Ingresa tu correo y te enviaremos un enlace de acceso.'}
            </p>

            {/* Mode tabs */}
            {mode !== 'reset' && (
              <div className="mt-6 grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#09090D] border border-white/6">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                    setInfo(null);
                  }}
                  className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    mode === 'login'
                      ? 'bg-violet-600 text-white'
                      : 'text-[#A1A1B5] hover:text-white'
                  }`}
                >
                  Entrar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                    setInfo(null);
                  }}
                  className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    mode === 'register'
                      ? 'bg-violet-600 text-white'
                      : 'text-[#A1A1B5] hover:text-white'
                  }`}
                >
                  Registrarme
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {mode === 'register' && (
                <div>
                  <FieldLabel htmlFor="auth-name">Tu nombre</FieldLabel>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#71718A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ej. Ángel"
                      autoComplete="name"
                      className={`${inputClass} pl-10`}
                    />
                  </div>
                </div>
              )}

              <div>
                <FieldLabel htmlFor="auth-email">Correo electrónico</FieldLabel>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#71718A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tu@correo.com"
                    autoComplete="email"
                    className={`${inputClass} pl-10`}
                  />
                </div>
              </div>

              {mode !== 'reset' && (
                <div>
                  <FieldLabel htmlFor="auth-password">Contraseña</FieldLabel>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#71718A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-password"
                      type={showPass ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      className={`${inputClass} pl-10 pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#71718A] hover:text-white cursor-pointer"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              {mode === 'register' && (
                <div>
                  <FieldLabel htmlFor="auth-confirm">Confirmar contraseña</FieldLabel>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#71718A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-confirm"
                      type={showPass ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repite tu contraseña"
                      autoComplete="new-password"
                      className={`${inputClass} pl-10`}
                    />
                  </div>
                </div>
              )}

              {error && (
                <div className="rounded-xl bg-red-500/12 border border-red-500/30 px-3.5 py-2.5 text-xs text-red-200 leading-relaxed">
                  {error}
                </div>
              )}

              {info && (
                <div className="rounded-xl bg-emerald-500/12 border border-emerald-500/30 px-3.5 py-2.5 text-xs text-emerald-200 leading-relaxed">
                  {info}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[48px] rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white transition-colors cursor-pointer disabled:opacity-60"
              >
                {busy
                  ? 'Procesando...'
                  : mode === 'login'
                    ? 'Entrar a PUCHITO OS'
                    : mode === 'register'
                      ? 'Crear mi espacio'
                      : 'Enviar enlace de recuperación'}
              </button>
            </form>

            {mode === 'login' && (
              <div className="mt-3 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setMode('reset');
                    setError(null);
                    setInfo(null);
                  }}
                  className="text-xs text-violet-300 hover:text-violet-200 transition-colors cursor-pointer"
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </div>
            )}

            {mode === 'reset' && (
              <div className="mt-3 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                    setInfo(null);
                  }}
                  className="text-xs text-violet-300 hover:text-violet-200 transition-colors cursor-pointer"
                >
                  Volver a iniciar sesión
                </button>
              </div>
            )}

            <div className="my-5 flex items-center gap-3 text-xs text-[#71718A]">
              <div className="flex-1 h-px bg-white/8" />
              <span>o continúa con</span>
              <div className="flex-1 h-px bg-white/8" />
            </div>

            <button
              type="button"
              onClick={handleGoogle}
              disabled={busy}
              className="w-full min-h-[46px] rounded-xl bg-white/6 hover:bg-white/10 border border-white/10 text-sm font-medium text-[#F4F4F6] flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.2-.9 2.3-2 3l3.2 2.5c1.9-1.7 3-4.3 3-7.3 0-.7-.1-1.4-.2-2.1H12z" />
                <path fill="#34A853" d="M12 22c2.7 0 5-.9 6.7-2.4l-3.2-2.5c-.9.6-2.1 1-3.5 1-2.7 0-4.9-1.8-5.7-4.2H3v2.6C4.7 19.8 8.1 22 12 22z" />
                <path fill="#FBBC05" d="M6.3 13.9c-.2-.6-.3-1.2-.3-1.9s.1-1.3.3-1.9V7.5H3C2.4 8.9 2 10.4 2 12s.4 3.1 1 4.5l3.3-2.6z" />
                <path fill="#4285F4" d="M12 5.9c1.5 0 2.8.5 3.9 1.5l2.9-2.9C17 2.9 14.7 2 12 2 8.1 2 4.7 4.2 3 7.5l3.3 2.6c.8-2.4 3-4.2 5.7-4.2z" />
              </svg>
              Continuar con Google
            </button>
          </div>

          <div className="hidden lg:flex justify-center mt-6">
            <PWAInstallButton />
          </div>
        </div>
      </div>
    </div>
  );
};
