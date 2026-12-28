'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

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
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  register: (params: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
  }) => Promise<{ ok: boolean; error?: string }>;
  loginWithGoogleDemo: (params: {
    name: string;
    email: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
}

const ACCOUNTS_KEY = 'prototipo_salao_accounts_v1';
const SESSION_KEY = 'prototipo_salao_session_v1';

const AuthContext = createContext<AuthContextValue | null>(null);

async function hashPassword(password: string): Promise<string> {
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const data = new TextEncoder().encode(`hairclub-demo::${password}`);
    const digest = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback simples caso Web Crypto não esteja disponível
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
    // ignora falha de armazenamento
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
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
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
        // ignora erro de leitura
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
    const publicUser = toPublicUser(found);
    setUser(publicUser);
    try {
      window.localStorage.setItem(SESSION_KEY, found.id);
    } catch {
      // ignora erro de gravação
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

    if (name.length < 2) {
      return { ok: false, error: 'Informe seu nome.' };
    }
    if (!email.includes('@')) {
      return { ok: false, error: 'Informe um e-mail válido.' };
    }
    if (password.length < 4) {
      return { ok: false, error: 'A senha deve ter pelo menos 4 caracteres.' };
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
    const publicUser = toPublicUser(newAccount);
    setUser(publicUser);
    try {
      window.localStorage.setItem(SESSION_KEY, newAccount.id);
    } catch {
      // ignora erro de gravação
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
    const publicUser = toPublicUser(target);
    setUser(publicUser);
    try {
      window.localStorage.setItem(SESSION_KEY, target.id);
    } catch {
      // ignora erro de gravação
    }
    return { ok: true };
  };

  const logout = () => {
    setUser(null);
    try {
      window.localStorage.removeItem(SESSION_KEY);
    } catch {
      // ignora erro de remoção
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, ready, login, register, loginWithGoogleDemo, logout }}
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
