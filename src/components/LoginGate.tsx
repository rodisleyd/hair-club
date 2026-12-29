'use client';

import React, { useState } from 'react';
import { Eye, EyeOff, Loader2, LogIn, UserPlus } from 'lucide-react';
import { useAuth, type UserRole } from '@/lib/auth';
import { useSalon } from '@/lib/store';

export function LoginGate({ children }: { children: React.ReactNode }) {
  const {
    user,
    ready,
    isSupabaseMode,
    login,
    register,
    loginWithGoogle,
    loginWithGoogleDemo,
  } = useAuth();
  const { settings } = useSalon();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('professional');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [googleOpen, setGoogleOpen] = useState(false);
  const [googleName, setGoogleName] = useState('Ana Clara (Google Demo)');
  const [googleEmail, setGoogleEmail] = useState('ana.google@gmail.com');

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--surface-bg)]">
        <div className="flex items-center gap-2.5 text-sm text-[var(--text-muted)]">
          <Loader2
            className="h-5 w-5 animate-spin"
            style={{ color: 'var(--salon-primary)' }}
          />
          <span>Carregando {settings.name}...</span>
        </div>
      </div>
    );
  }

  if (user) {
    return <>{children}</>;
  }

  const initials = settings.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      const result =
        mode === 'login'
          ? await login(email, password)
          : await register({ name, email, password, role });
      if (!result.ok) {
        setError(result.error || 'Não foi possível entrar.');
      } else if ('info' in result && typeof result.info === 'string' && result.info) {
        setInfo(result.info);
        setMode('login');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleClick = async () => {
    setError('');
    setInfo('');
    if (isSupabaseMode) {
      setBusy(true);
      try {
        const res = await loginWithGoogle();
        if (!res.ok) setError(res.error || 'Erro ao iniciar login com Google.');
      } finally {
        setBusy(false);
      }
      return;
    }
    setGoogleOpen(true);
  };

  const fillDemo = (demoEmail: string) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword('123456');
    setError('');
    setGoogleOpen(false);
  };

  const handleGoogleDemo = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const result = await loginWithGoogleDemo({
        name: googleName,
        email: googleEmail,
      });
      if (!result.ok) {
        setError(result.error || 'Não foi possível entrar com Google.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--surface-bg)] flex flex-col justify-center px-4 py-10">
      <div className="w-full max-w-md mx-auto space-y-6">
        {/* Identidade */}
        <div className="text-center space-y-2">
          {settings.logoUrl ? (
            <img
              src={settings.logoUrl}
              alt={settings.name}
              className="mx-auto h-16 w-16 rounded-2xl object-cover border border-[var(--surface-border)] shadow-xs"
            />
          ) : (
            <div
              className="mx-auto h-16 w-16 rounded-2xl flex items-center justify-center text-white font-serif text-2xl font-bold shadow-xs"
              style={{ backgroundColor: 'var(--salon-primary)' }}
            >
              {initials || 'HC'}
            </div>
          )}
          <h1 className="font-serif text-3xl font-bold text-[var(--text-main)]">
            {settings.name}
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            {settings.tagline}
          </p>
        </div>

        {/* Cartão Login / Cadastro */}
        <div className="rounded-3xl bg-white border border-[var(--surface-border)] p-6 sm:p-7 shadow-xs space-y-5">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--surface-bg)]">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className="min-h-[42px] rounded-lg text-sm font-semibold transition cursor-pointer"
              style={
                mode === 'login'
                  ? { backgroundColor: '#fff', color: 'var(--salon-primary)' }
                  : { color: 'var(--text-muted)' }
              }
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className="min-h-[42px] rounded-lg text-sm font-semibold transition cursor-pointer"
              style={
                mode === 'register'
                  ? { backgroundColor: '#fff', color: 'var(--salon-primary)' }
                  : { color: 'var(--text-muted)' }
              }
            >
              Criar conta
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[var(--text-main)]">
                  Nome completo
                </span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex.: Ana Souza"
                  required
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-sm text-[var(--text-main)]"
                />
              </label>
            )}

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[var(--text-main)]">
                E-mail
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                autoComplete="email"
                required
                className="w-full min-h-[48px] px-4 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-sm text-[var(--text-main)]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[var(--text-main)]">
                Senha
              </span>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Digite sua senha"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  required
                  className="w-full min-h-[48px] pl-4 pr-12 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-sm text-[var(--text-main)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
                  aria-label={showPassword ? 'Ocultar senha' : 'Ver senha'}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </label>

            {mode === 'register' && (
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[var(--text-main)]">
                  Perfil
                </span>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-sm text-[var(--text-main)]"
                >
                  <option value="admin">Administradora / Dona</option>
                  <option value="professional">Profissional</option>
                  <option value="assistant">Assistente</option>
                </select>
              </label>
            )}

            {info && (
              <p className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5">
                {info}
              </p>
            )}

            {error && (
              <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[52px] rounded-2xl text-white font-semibold text-base inline-flex items-center justify-center gap-2 active:scale-[0.99] transition cursor-pointer disabled:opacity-70"
              style={{ backgroundColor: 'var(--salon-primary)' }}
            >
              {busy ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : mode === 'login' ? (
                <>
                  <LogIn className="h-5 w-5" />
                  Entrar
                </>
              ) : (
                <>
                  <UserPlus className="h-5 w-5" />
                  Criar conta e entrar
                </>
              )}
            </button>
          </form>

          {/* Divisor e botão Google */}
          <div className="space-y-3">
            <div className="flex items-center gap-3 text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
              <div className="h-px flex-1 bg-[var(--surface-border)]" />
              <span>ou</span>
              <div className="h-px flex-1 bg-[var(--surface-border)]" />
            </div>

            {!googleOpen ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleGoogleClick()}
                className="w-full min-h-[48px] rounded-2xl bg-white border border-[var(--surface-border)] hover:border-[var(--salon-secondary)] text-sm font-semibold text-[var(--text-main)] inline-flex items-center justify-center gap-2.5 transition cursor-pointer disabled:opacity-70"
              >
                <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                Continuar com Google
              </button>
            ) : (
              <form
                onSubmit={handleGoogleDemo}
                className="rounded-2xl bg-[var(--surface-bg)] border border-[var(--surface-border)] p-4 space-y-2.5"
              >
                <p className="text-[11px] font-semibold text-[var(--text-main)]">
                  Simulação Google (modo demonstração)
                </p>
                <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
                  No protótipo sem backend OAuth, confirme um nome e e-mail para
                  simular o acesso pelo Google.
                </p>
                <input
                  type="text"
                  value={googleName}
                  onChange={(e) => setGoogleName(e.target.value)}
                  placeholder="Nome"
                  required
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[var(--surface-border)] bg-white text-xs text-[var(--text-main)]"
                />
                <input
                  type="email"
                  value={googleEmail}
                  onChange={(e) => setGoogleEmail(e.target.value)}
                  placeholder="seu@gmail.com"
                  required
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[var(--surface-border)] bg-white text-xs text-[var(--text-main)]"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={busy}
                    className="flex-1 min-h-[40px] rounded-xl text-white text-xs font-semibold cursor-pointer"
                    style={{ backgroundColor: 'var(--salon-primary)' }}
                  >
                    Entrar (demo Google)
                  </button>
                  <button
                    type="button"
                    onClick={() => setGoogleOpen(false)}
                    className="min-h-[40px] px-3 rounded-xl bg-white border border-[var(--surface-border)] text-xs font-medium text-[var(--text-muted)] cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Acessos rápidos apenas em modo local */}
          {!isSupabaseMode && (
            <div className="pt-3 border-t border-[var(--surface-border)] space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] text-center">
                Acessos de demonstração (senha: 123456)
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => fillDemo('camila@hairclub.demo')}
                  className="min-h-[40px] px-3 rounded-xl bg-[var(--surface-bg)] border border-[var(--surface-border)] text-xs font-medium text-[var(--text-main)] cursor-pointer hover:border-[var(--salon-secondary)]"
                >
                  Administradora
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('profissional@hairclub.demo')}
                  className="min-h-[40px] px-3 rounded-xl bg-[var(--surface-bg)] border border-[var(--surface-border)] text-xs font-medium text-[var(--text-main)] cursor-pointer hover:border-[var(--salon-secondary)]"
                >
                  Profissional
                </button>
              </div>
            </div>
          )}
        </div>

        <p className="text-center text-[11px] text-[var(--text-muted)] leading-relaxed">
          {isSupabaseMode
            ? 'Acesso seguro conectado ao Supabase.'
            : 'Modo protótipo: contas e senhas (com hash SHA-256) ficam salvas apenas neste dispositivo.'}
        </p>
      </div>
    </div>
  );
}
