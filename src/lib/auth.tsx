'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from './supabase/client';

export type UserRole = 'admin' | 'professional' | 'assistant';

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administradora',
  professional: 'Profissional',
  assistant: 'Assistente',
};

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

interface StoredAccount extends AuthUser {
  passwordHash: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  ready: boolean;
  isSupabaseMode: boolean;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  register: (params: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
  }) => Promise<{ ok: boolean; error?: string; info?: string }>;
  loginWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  loginWithGoogleDemo: (params: {
    name: string;
    email: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
}

const ACCOUNTS_KEY = 'prototipo_salao_accounts_v1';
const SESSION_KEY = 'prototipo_salao_session_v1';

const AuthContext = createContext<AuthContextValue | null>(null);

function mapSupabaseUser(supaUser: User): AuthUser {
  const displayName =
    (typeof supaUser.user_metadata?.full_name === 'string' &&
      supaUser.user_metadata.full_name.trim()) ||
    (typeof supaUser.user_metadata?.name === 'string' &&
      supaUser.user_metadata.name.trim()) ||
    supaUser.email?.split('@')[0] ||
    'Usuária';

  return {
    id: supaUser.id,
    name: displayName,
    email: supaUser.email ?? '',
    // Papel visual padrão; permissões reais são sempre validadas no Postgres/RLS
    role: 'admin',
    createdAt: supaUser.created_at ?? new Date().toISOString(),
  };
}

async function hashPassword(password: string): Promise<string> {
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const data = new TextEncoder().encode(`hairclub-demo::${password}`);
    const digest = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `fb:${btoa(unescape(encodeURIComponent(password)))}`;
}

async function seedDemoAccounts(): Promise<StoredAccount[]> {
  const demoHash = await hashPassword('123456');
  return [
    {
      id: 'user-admin-demo',
      name: 'Camila Andrade',
      email: 'camila@hairclub.demo',
      role: 'admin',
      createdAt: '2026-12-01T10:00:00.000Z',
      passwordHash: demoHash,
    },
    {
      id: 'user-pro-demo',
      name: 'Marina Costa',
      email: 'profissional@hairclub.demo',
      role: 'professional',
      createdAt: '2026-12-01T10:05:00.000Z',
      passwordHash: demoHash,
    },
  ];
}

function readAccounts(): StoredAccount[] {
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredAccount[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAccounts(accounts: StoredAccount[]): void {
  try {
    window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // ignora erro de armazenamento
  }
}

function toPublicUser(acc: StoredAccount): AuthUser {
  return {
    id: acc.id,
    name: acc.name,
    email: acc.email,
    role: acc.role,
    createdAt: acc.createdAt,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const isSupabaseMode = isSupabaseConfigured();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      let active = true;
      supabase.auth
        .getSession()
        .then(({ data }) => {
          if (!active) return;
          setUser(data.session?.user ? mapSupabaseUser(data.session.user) : null);
          setReady(true);
        })
        .catch(() => {
          if (active) setReady(true);
        });

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        setUser(session?.user ? mapSupabaseUser(session.user) : null);
      });

      return () => {
        active = false;
        subscription.unsubscribe();
      };
    }

    // Fallback local (quando Supabase não está configurado)
    let active = true;
    (async () => {
      let accounts = readAccounts();
      if (accounts.length === 0) {
        accounts = await seedDemoAccounts();
        writeAccounts(accounts);
      }
      try {
        const sessionId = window.localStorage.getItem(SESSION_KEY);
        if (sessionId) {
          const found = accounts.find((a) => a.id === sessionId);
          if (found && active) setUser(toPublicUser(found));
        }
      } catch {
        // ignora erro
      }
      if (active) setReady(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  const login = async (email: string, password: string) => {
    const normalized = email.trim().toLowerCase();
    if (!normalized || !password) {
      return { ok: false, error: 'Informe e-mail e senha.' };
    }

    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      const { error } = await supabase.auth.signInWithPassword({
        email: normalized,
        password,
      });
      if (error) {
        return {
          ok: false,
          error:
            error.message === 'Invalid login credentials'
              ? 'E-mail ou senha incorretos.'
              : error.message === 'Email not confirmed'
                ? 'Confirme seu e-mail antes de entrar (verifique sua caixa de entrada).'
                : error.message,
        };
      }
      return { ok: true };
    }

    let accounts = readAccounts();
    if (accounts.length === 0) {
      accounts = await seedDemoAccounts();
      writeAccounts(accounts);
    }
    const found = accounts.find((a) => a.email.toLowerCase() === normalized);
    if (!found) {
      return { ok: false, error: 'Usuário não encontrado. Verifique o e-mail ou crie uma conta.' };
    }
    const hashed = await hashPassword(password);
    if (found.passwordHash !== hashed) {
      return { ok: false, error: 'Senha incorreta.' };
    }
    setUser(toPublicUser(found));
    try {
      window.localStorage.setItem(SESSION_KEY, found.id);
    } catch {
      // ignora erro
    }
    return { ok: true };
  };

  const register = async (params: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
  }) => {
    const name = params.name.trim();
    const email = params.email.trim().toLowerCase();
    const password = params.password;

    if (name.length < 2) return { ok: false, error: 'Informe seu nome.' };
    if (!email.includes('@')) return { ok: false, error: 'Informe um e-mail válido.' };
    if (password.length < 6) {
      return { ok: false, error: 'A senha deve ter pelo menos 6 caracteres.' };
    }

    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: name },
          emailRedirectTo:
            typeof window !== 'undefined' ? window.location.origin : undefined,
        },
      });
      if (error) {
        return { ok: false, error: error.message };
      }
      if (!data.session) {
        return {
          ok: true,
          info: 'Conta criada! Verifique seu e-mail para confirmar o acesso e depois clique em Entrar.',
        };
      }
      return { ok: true };
    }

    const accounts = readAccounts();
    if (accounts.some((a) => a.email.toLowerCase() === email)) {
      return { ok: false, error: 'Já existe um usuário com esse e-mail.' };
    }

    const newAccount: StoredAccount = {
      id: `user-${Date.now()}`,
      name,
      email,
      role: params.role,
      createdAt: new Date().toISOString(),
      passwordHash: await hashPassword(password),
    };
    writeAccounts([newAccount, ...accounts]);
    setUser(toPublicUser(newAccount));
    try {
      window.localStorage.setItem(SESSION_KEY, newAccount.id);
    } catch {
      // ignora erro
    }
    return { ok: true };
  };

  const loginWithGoogle = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      return { ok: false, error: 'Supabase não configurado neste ambiente.' };
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo:
          typeof window !== 'undefined' ? window.location.origin : undefined,
      },
    });
    if (error) {
      return {
        ok: false,
        error:
          'Google OAuth ainda não está ativo no painel do Supabase. Ative em Authentication → Providers → Google.',
      };
    }
    return { ok: true };
  };

  const loginWithGoogleDemo = async (params: { name: string; email: string }) => {
    const email = params.email.trim().toLowerCase();
    const name = params.name.trim() || 'Usuária Google';
    if (!email.includes('@')) {
      return { ok: false, error: 'Informe um e-mail Google válido.' };
    }
    const accounts = readAccounts();
    let target = accounts.find((a) => a.email.toLowerCase() === email);
    if (!target) {
      target = {
        id: `user-google-${Date.now()}`,
        name,
        email,
        role: 'professional',
        createdAt: new Date().toISOString(),
        passwordHash: 'oauth-google-demo',
      };
      writeAccounts([target, ...accounts]);
    }
    setUser(toPublicUser(target));
    try {
      window.localStorage.setItem(SESSION_KEY, target.id);
    } catch {
      // ignora erro
    }
    return { ok: true };
  };

  const logout = async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    try {
      window.localStorage.removeItem(SESSION_KEY);
    } catch {
      // ignora erro
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        ready,
        isSupabaseMode,
        login,
        register,
        loginWithGoogle,
        loginWithGoogleDemo,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider.');
  }
  return ctx;
}
