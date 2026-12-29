'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Clock,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { useSalon } from '@/lib/store';

function formatDateBr(iso: string) {
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: 'short',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export default function DashboardPage() {
  const { settings, analyses, products, cloudSynced } = useSalon();
  const activeProducts = products.filter((p) => p.active).length;

  return (
    <div className="space-y-6">
      {/* Hero */}
      <section
        className="rounded-3xl p-6 sm:p-8 text-white shadow-sm"
        style={{
          background:
            'linear-gradient(135deg, var(--salon-primary) 0%, color-mix(in srgb, var(--salon-primary) 78%, black) 100%)',
        }}
      >
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/80">
          Olá, {settings.ownerName || 'profissional'}
        </p>
        <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-bold leading-tight">
          Análise capilar com a cara do seu salão
        </h1>
        <p className="mt-3 text-sm sm:text-base text-white/85 leading-relaxed max-w-xl">
          Tire ou envie fotos do cabelo, responda um questionário rápido e gere
          um relatório completo com cronograma, rotina, produtos e cortes.
        </p>

        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <Link
            href="/nova-analise"
            className="inline-flex items-center justify-center gap-2 min-h-[52px] px-6 rounded-2xl bg-white font-semibold text-base shadow-sm active:scale-[0.99] transition"
            style={{ color: 'var(--salon-primary)' }}
          >
            <Sparkles className="h-5 w-5" />
            Nova análise
          </Link>
          <Link
            href="/configuracoes"
            className="inline-flex items-center justify-center gap-2 min-h-[52px] px-5 rounded-2xl border border-white/30 bg-white/10 text-white font-medium text-sm hover:bg-white/15 transition"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Personalizar salão
          </Link>
        </div>
      </section>

      {/* Atalhos rápidos */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4">
        <Link
          href="/catalogo"
          className="rounded-2xl bg-white border border-[var(--surface-border)] p-4 sm:p-5 flex flex-col justify-between min-h-[120px] hover:border-[var(--salon-secondary)] transition"
        >
          <div
            className="h-10 w-10 rounded-xl flex items-center justify-center"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--salon-secondary) 22%, white)',
              color: 'var(--salon-primary)',
            }}
          >
            <ShoppingBag className="h-5 w-5" />
          </div>
          <div className="mt-4">
            <p className="font-semibold text-base text-[var(--text-main)]">Catálogo</p>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              {activeProducts} {activeProducts === 1 ? 'produto ativo' : 'produtos ativos'}
            </p>
          </div>
        </Link>

        <Link
          href="/configuracoes"
          className="rounded-2xl bg-white border border-[var(--surface-border)] p-4 sm:p-5 flex flex-col justify-between min-h-[120px] hover:border-[var(--salon-secondary)] transition"
        >
          <div
            className="h-10 w-10 rounded-xl flex items-center justify-center"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--salon-primary) 10%, white)',
              color: 'var(--salon-primary)',
            }}
          >
            <SlidersHorizontal className="h-5 w-5" />
          </div>
          <div className="mt-4">
            <p className="font-semibold text-base text-[var(--text-main)]">
              Identidade
            </p>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Nome, cores e rodapé
            </p>
          </div>
        </Link>
      </section>

      {/* Análises recentes */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-xl font-bold text-[var(--text-main)]">
              Análises recentes
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              {cloudSynced
                ? 'Histórico sincronizado na nuvem'
                : 'Histórico fictício de demonstração'}
            </p>
          </div>
          <span
            className="text-[11px] font-semibold px-2.5 py-1 rounded-full"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--salon-secondary) 22%, white)',
              color: 'var(--salon-primary)',
            }}
          >
            {cloudSynced
              ? `${analyses.length} ${analyses.length === 1 ? 'análise' : 'análises'}`
              : 'Demonstração'}
          </span>
        </div>

        {analyses.length === 0 ? (
          <div className="rounded-2xl bg-white border border-dashed border-[var(--surface-border)] p-8 text-center">
            <p className="font-semibold text-[var(--text-main)]">
              Nenhuma análise ainda
            </p>
            <p className="text-sm text-[var(--text-muted)] mt-1">
              Comece uma nova análise para ver o relatório completo.
            </p>
            <Link
              href="/nova-analise"
              className="mt-4 inline-flex items-center gap-2 min-h-[48px] px-5 rounded-xl text-white font-semibold text-sm"
              style={{ backgroundColor: 'var(--salon-primary)' }}
            >
              <Sparkles className="h-4 w-4" />
              Iniciar primeira análise
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {analyses.map((item) => (
              <Link
                key={item.id}
                href={`/relatorio/${item.id}`}
                className="block rounded-2xl bg-white border border-[var(--surface-border)] p-4 sm:p-5 hover:border-[var(--salon-secondary)] transition"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-base text-[var(--text-main)] truncate">
                        {item.clientName}
                      </p>
                      <span
                        className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                        style={{
                          backgroundColor:
                            'color-mix(in srgb, var(--salon-primary) 10%, white)',
                          color: 'var(--salon-primary)',
                        }}
                      >
                        Tipo {item.curlPattern}
                      </span>
                    </div>
                    <p className="text-sm text-[var(--text-muted)] mt-1">
                      Objetivo: {item.mainGoal}
                    </p>
                    <div className="flex items-center gap-3 mt-2 text-xs text-[var(--text-muted)]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {formatDateBr(item.createdAt)}
                      </span>
                      <span>Confiança {item.confidence}</span>
                      <span>{item.mode === 'demo' ? 'Exemplo' : 'IA'}</span>
                    </div>
                  </div>
                  <ArrowRight className="h-5 w-5 shrink-0 text-[var(--text-muted)]" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <p className="text-xs text-[var(--text-muted)] text-center pt-2 leading-relaxed">
        {settings.reportFooter}
      </p>
    </div>
  );
}
