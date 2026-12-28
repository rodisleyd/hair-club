'use client';

import React, { useState } from 'react';
import { Eye, EyeOff, Loader2, LogIn, UserPlus } from 'lucide-react';
import { useAuth, type UserRole } from '@/lib/auth';
import { useSalon } from '@/lib/store';

export function LoginGate({ children }: { children: React.ReactNode }) {
  const { user, ready, login, register } = useAuth();
  const { settings } = useSalon();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('professional');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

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
    setBusy(true);
    try {
      const result =
        mode === 'login'
          ? await login(email, password)
          : await register({ name, email, password, role });
      if (!result.ok) {
        setError(result.error || 'Não foi possível entrar.');
      }
    } finally {
      setBusy(false);
    }
  };

  const fillDemo = (demoEmail: string) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword('123456');
    setError('');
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

          {/* Acessos rápidos para demonstração */}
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
        </div>

        <p className="text-center text-[11px] text-[var(--text-muted)] leading-relaxed">
          Modo protótipo: contas e senhas (com hash SHA-256) ficam salvas
          apenas neste dispositivo.
        </p>
      </div>
    </div>
  );
}
