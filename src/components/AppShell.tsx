'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, LogOut, Sparkles, ShoppingBag, SlidersHorizontal } from 'lucide-react';
import { useSalon } from '@/lib/store';
import { useAuth, USER_ROLE_LABELS } from '@/lib/auth';

const NAV_ITEMS = [
  { href: '/', label: 'Início', icon: Home },
  { href: '/nova-analise', label: 'Analisar', icon: Sparkles },
  { href: '/catalogo', label: 'Catálogo', icon: ShoppingBag },
  { href: '/configuracoes', label: 'Salão', icon: SlidersHorizontal },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { settings } = useSalon();
  const { user, logout } = useAuth();

  const initials = settings.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href);

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[var(--surface-bg)]">
      {/* Desktop sidebar */}
      <aside className="no-print hidden md:flex md:flex-col md:w-64 md:shrink-0 bg-white border-r border-[var(--surface-border)] sticky top-0 h-screen">
        <div className="p-6 border-b border-[var(--surface-border)]">
          <Link href="/" className="flex items-center gap-3">
            {settings.logoUrl ? (
              <img
                src={settings.logoUrl}
                alt={settings.name}
                className="h-10 w-10 rounded-full object-cover border border-[var(--surface-border)]"
              />
            ) : (
              <div
                className="h-10 w-10 rounded-full flex items-center justify-center text-white font-serif font-bold text-sm shrink-0"
                style={{ backgroundColor: 'var(--salon-primary)' }}
              >
                {initials || 'SC'}
              </div>
            )}
            <div className="min-w-0">
              <p className="font-serif font-bold text-base leading-tight truncate text-[var(--text-main)]">
                {settings.name}
              </p>
              <p className="text-xs text-[var(--text-muted)] truncate">
                {settings.tagline}
              </p>
            </div>
          </Link>
        </div>

        <nav className="flex-1 p-3 space-y-1" aria-label="Menu principal">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium transition-colors"
                style={
                  active
                    ? {
                        backgroundColor: 'color-mix(in srgb, var(--salon-primary) 10%, transparent)',
                        color: 'var(--salon-primary)',
                      }
                    : { color: 'var(--text-muted)' }
                }
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 m-3 rounded-xl bg-[var(--surface-bg)] border border-[var(--surface-border)] space-y-2.5">
          {user && (
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[var(--text-main)] truncate">
                {user.name}
              </p>
              <p className="text-[11px] text-[var(--text-muted)] truncate">
                {USER_ROLE_LABELS[user.role]}
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={logout}
            className="w-full min-h-[38px] rounded-lg bg-white border border-[var(--surface-border)] text-xs font-semibold text-[var(--text-main)] inline-flex items-center justify-center gap-1.5 cursor-pointer hover:border-[var(--salon-secondary)]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sair
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile header */}
        <header className="no-print md:hidden sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[var(--surface-border)] px-4 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            {settings.logoUrl ? (
              <img
                src={settings.logoUrl}
                alt={settings.name}
                className="h-9 w-9 rounded-full object-cover border border-[var(--surface-border)] shrink-0"
              />
            ) : (
              <div
                className="h-9 w-9 rounded-full flex items-center justify-center text-white font-serif font-bold text-xs shrink-0"
                style={{ backgroundColor: 'var(--salon-primary)' }}
              >
                {initials || 'SC'}
              </div>
            )}
            <div className="min-w-0">
              <p className="font-serif font-bold text-base leading-tight truncate text-[var(--text-main)]">
                {settings.name}
              </p>
              <p className="text-[11px] text-[var(--text-muted)] truncate">
                {settings.tagline}
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={logout}
            className="shrink-0 min-h-[38px] px-3 rounded-full border border-[var(--surface-border)] bg-[var(--surface-bg)] text-xs font-semibold text-[var(--text-main)] inline-flex items-center gap-1.5 cursor-pointer"
            aria-label="Sair"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sair
          </button>
        </header>

        <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-6 pb-28 md:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav
        aria-label="Navegação inferior"
        className="no-print md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur border-t border-[var(--surface-border)] px-2 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4 h-16">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors"
                style={{
                  color: active ? 'var(--salon-primary)' : 'var(--text-muted)',
                }}
              >
                <span
                  className="flex items-center justify-center h-8 w-12 rounded-full transition-colors"
                  style={
                    active
                      ? {
                          backgroundColor:
                            'color-mix(in srgb, var(--salon-primary) 12%, transparent)',
                        }
                      : undefined
                  }
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
