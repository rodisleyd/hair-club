'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  ChevronDown,
  ChevronUp,
  Droplets,
  Eye,
  ExternalLink,
  FlaskConical,
  Leaf,
  Lock,
  MessageCircle,
  Printer,
  Scissors,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Store,
} from 'lucide-react';
import { useSalon } from '@/lib/store';
import { getStoredReportById } from '@/lib/reports-storage';
import type { StoredAnalysisReport } from '@/lib/report-schema';
import type { ProductItem } from '@/lib/types';

function normalizeCategory(text: string): string {
  return text.trim().toLowerCase();
}

function matchProductsForCategory(
  products: ProductItem[],
  category: string,
  curlPattern: string,
): ProductItem[] {
  const target = normalizeCategory(category);
  return products
    .filter((p) => {
      if (!p.active) return false;
      const cat = normalizeCategory(p.category);
      const sameCategory =
        cat === target || cat.includes(target) || target.includes(cat);
      if (!sameCategory) return false;
      if (p.hairTypes.length === 0) return true;
      return p.hairTypes.some(
        (ht) => ht.toUpperCase() === curlPattern.toUpperCase(),
      );
    })
    .sort((a, b) => Number(b.soldBySalon) - Number(a.soldBySalon));
}

function formatPriceBr(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export default function RelatorioPage() {
  const params = useParams<{ id: string }>();
  const { settings, products, hydrated, fetchAnalysisReportById } = useSalon();
  const [entry, setEntry] = useState<StoredAnalysisReport | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [showProNotes, setShowProNotes] = useState(false);

  useEffect(() => {
    if (!hydrated || !params?.id) return;
    let active = true;
    (async () => {
      const fromCloud = await fetchAnalysisReportById(params.id);
      if (!active) return;
      if (fromCloud) {
        setEntry(fromCloud);
        setLoaded(true);
        return;
      }
      const found = getStoredReportById(
        params.id,
        settings.salon_id,
        settings.services,
      );
      setEntry(found);
      setLoaded(true);
    })();
    return () => {
      active = false;
    };
  }, [
    hydrated,
    params?.id,
    settings.salon_id,
    settings.services,
    fetchAnalysisReportById,
  ]);

  if (!loaded) {
    return (
      <div className="rounded-3xl bg-white border border-[var(--surface-border)] p-8 text-center text-sm text-[var(--text-muted)]">
        Carregando relatório...
      </div>
    );
  }

  if (!entry) {
    return (
      <div className="rounded-3xl bg-white border border-[var(--surface-border)] p-6 sm:p-8 text-center space-y-4">
        <h1 className="font-serif text-2xl font-bold text-[var(--text-main)]">
          Relatório não encontrado
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          Esse relatório pode ter sido removido ou pertence a outro navegador.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center min-h-[48px] px-5 rounded-xl text-white font-semibold text-sm"
          style={{ backgroundColor: 'var(--salon-primary)' }}
        >
          Voltar ao início
        </Link>
      </div>
    );
  }

  const { report } = entry;
  const dateLabel = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date(entry.createdAt));

  const whatsappSummary = [
    `*${settings.name} — Análise Capilar*`,
    `Cliente: ${entry.clientName}`,
    `Tipo aparente: ${report.hairType.curlPattern} (confiança ${report.hairType.confidence})`,
    `Objetivo: ${entry.mainGoal}`,
    '',
    report.summaryForClient,
    '',
    `Prioridades: ${report.priorities.slice(0, 2).join(' | ')}`,
    '',
    entry.mode === 'demo'
      ? '(Relatório de exemplo — modo demonstração)'
      : 'Orientação cosmética de apoio à profissional.',
  ].join('\n');

  const whatsappPhone = settings.whatsapp.replace(/\D/g, '');
  const whatsappUrl = whatsappPhone
    ? `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(whatsappSummary)}`
    : `https://wa.me/?text=${encodeURIComponent(whatsappSummary)}`;

  return (
    <div className="space-y-5">
      {/* Navegação superior */}
      <div className="no-print flex items-center justify-between gap-2 flex-wrap">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-main)] min-h-[40px]"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[40px] px-3.5 rounded-xl bg-white border border-[var(--surface-border)] text-xs font-semibold text-[var(--text-main)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            PDF / Imprimir
          </button>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[40px] px-3.5 rounded-xl text-white text-xs font-semibold inline-flex items-center gap-1.5"
            style={{ backgroundColor: '#1E7A4C' }}
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp
          </a>
        </div>
      </div>

      {/* Aviso de modo demonstração */}
      {entry.mode === 'demo' && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900 flex items-start gap-2.5">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-amber-700" />
          <div>
            <p className="font-semibold">Relatório de exemplo (modo demonstração)</p>
            <p className="text-xs mt-0.5 leading-relaxed">
              {entry.demoReason ||
                'Exibindo dados ilustrativos realistas para demonstração.'}
            </p>
          </div>
        </div>
      )}

      {/* Cabeçalho / Resumo */}
      <section
        className="rounded-3xl p-6 sm:p-8 text-white space-y-4"
        style={{
          background:
            'linear-gradient(135deg, var(--salon-primary) 0%, color-mix(in srgb, var(--salon-primary) 80%, black) 100%)',
        }}
      >
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <p className="text-xs uppercase tracking-[0.12em] text-white/75 font-semibold">
              {settings.name} · {dateLabel}
            </p>
            <h1 className="mt-1 font-serif text-2xl sm:text-3xl font-bold">
              {entry.clientName}
            </h1>
          </div>
          <div className="rounded-2xl bg-white/15 border border-white/25 px-4 py-2 text-center">
            <p className="text-[11px] uppercase tracking-wider text-white/80">
              Tipo aparente
            </p>
            <p className="font-serif text-2xl font-bold leading-none mt-1">
              {report.hairType.curlPattern}
            </p>
            <p className="text-[11px] text-white/80 mt-1">
              Confiança {report.hairType.confidence}
            </p>
          </div>
        </div>

        <p className="text-sm sm:text-base text-white/90 leading-relaxed">
          {report.summaryForClient}
        </p>

        {report.priorities.length > 0 && (
          <div className="pt-2 space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-white/80">
              Prioridades de cuidado
            </p>
            <ul className="space-y-1">
              {report.priorities.map((item) => (
                <li
                  key={item}
                  className="text-sm text-white/90 flex items-start gap-2"
                >
                  <Sparkles className="h-4 w-4 shrink-0 mt-0.5 text-white/80" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Tipo de cabelo */}
      <section className="rounded-2xl bg-white border border-[var(--surface-border)] p-5 space-y-3">
        <h2 className="font-serif text-lg font-bold text-[var(--text-main)]">
          Tipo de cabelo
        </h2>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl bg-[var(--surface-bg)] p-3">
            <p className="text-xs text-[var(--text-muted)]">Comprimento</p>
            <p className="font-medium text-[var(--text-main)] mt-0.5">
              {report.hairType.length}
            </p>
          </div>
          <div className="rounded-xl bg-[var(--surface-bg)] p-3">
            <p className="text-xs text-[var(--text-muted)]">Volume</p>
            <p className="font-medium text-[var(--text-main)] mt-0.5">
              {report.hairType.volume}
            </p>
          </div>
          <div className="rounded-xl bg-[var(--surface-bg)] p-3">
            <p className="text-xs text-[var(--text-muted)]">Cor aparente</p>
            <p className="font-medium text-[var(--text-main)] mt-0.5">
              {report.hairType.color}
            </p>
          </div>
          <div className="rounded-xl bg-[var(--surface-bg)] p-3">
            <p className="text-xs text-[var(--text-muted)]">Espessura aparente</p>
            <p className="font-medium text-[var(--text-main)] mt-0.5">
              {report.hairType.thicknessAppearance}
            </p>
          </div>
        </div>
      </section>

      {/* Observado x Inferido */}
      <section className="grid sm:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white border border-[var(--surface-border)] p-5 space-y-2.5">
          <h2 className="font-serif text-lg font-bold text-[var(--text-main)] flex items-center gap-2">
            <Eye className="h-5 w-5" style={{ color: 'var(--salon-primary)' }} />
            Observado nas fotos
          </h2>
          <ul className="space-y-1.5 text-sm text-[var(--text-muted)]">
            {report.observed.map((item) => (
              <li key={item} className="leading-relaxed">
                • {item}
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl bg-white border border-[var(--surface-border)] p-5 space-y-2.5">
          <h2 className="font-serif text-lg font-bold text-[var(--text-main)] flex items-center gap-2">
            <Sparkles className="h-5 w-5" style={{ color: 'var(--salon-secondary)' }} />
            Inferido do questionário
          </h2>
          <ul className="space-y-1.5 text-sm text-[var(--text-muted)]">
            {report.inferred.map((item) => (
              <li key={item} className="leading-relaxed">
                • {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Estado aparente */}
      <section className="rounded-2xl bg-white border border-[var(--surface-border)] p-5 space-y-3">
        <h2 className="font-serif text-lg font-bold text-[var(--text-main)]">
          Estado aparente dos fios
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
          {[
            ['Ressecamento', report.condition.dryness],
            ['Frizz', report.condition.frizz],
            ['Oleosidade aparente', report.condition.oilinessAppearance],
            ['Sinais de quebra', report.condition.breakageSigns],
            ['Pontas', report.condition.ends],
          ].map(([label, val]) => (
            <div key={label} className="rounded-xl bg-[var(--surface-bg)] p-3">
              <p className="text-xs text-[var(--text-muted)]">{label}</p>
              <p className="font-medium text-[var(--text-main)] mt-0.5">{val}</p>
            </div>
          ))}
        </div>
        {report.condition.notes && (
          <p className="text-xs text-[var(--text-muted)] leading-relaxed">
            {report.condition.notes}
          </p>
        )}
      </section>

      {/* Cronograma 4 semanas */}
      <section className="rounded-2xl bg-white border border-[var(--surface-border)] p-5 space-y-4">
        <h2 className="font-serif text-lg font-bold text-[var(--text-main)] flex items-center gap-2">
          <Calendar className="h-5 w-5" style={{ color: 'var(--salon-primary)' }} />
          Cronograma capilar (4 semanas)
        </h2>
        <div className="grid sm:grid-cols-2 gap-3">
          {report.careSchedule.map((week) => (
            <div
              key={week.week}
              className="rounded-2xl bg-[var(--surface-bg)] border border-[var(--surface-border)] p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--text-muted)]">
                  Semana {week.week}
                </span>
                <span
                  className="text-xs font-semibold px-2.5 py-0.5 rounded-full text-white"
                  style={{ backgroundColor: 'var(--salon-primary)' }}
                >
                  {week.focus}
                </span>
              </div>
              <ul className="space-y-1 text-sm text-[var(--text-main)]">
                {week.actions.map((action) => (
                  <li key={action} className="leading-relaxed">
                    • {action}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Rotina */}
      <section className="rounded-2xl bg-white border border-[var(--surface-border)] p-5 space-y-3">
        <h2 className="font-serif text-lg font-bold text-[var(--text-main)] flex items-center gap-2">
          <Droplets className="h-5 w-5" style={{ color: 'var(--salon-primary)' }} />
          Rotina passo a passo
        </h2>
        <div className="space-y-2.5 text-sm">
          {[
            ['1. Lavagem', report.routine.wash],
            ['2. Condicionamento', report.routine.conditioning],
            ['3. Finalização', report.routine.finishing],
            ['4. Proteção térmica', report.routine.heatProtection],
          ].map(([title, text]) => (
            <div key={title} className="rounded-xl bg-[var(--surface-bg)] p-3.5">
              <p className="font-semibold text-[var(--text-main)]">{title}</p>
              <p className="text-[var(--text-muted)] mt-0.5 leading-relaxed">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Produtos (cruzamento honesto com o catálogo) */}
      <section className="rounded-2xl bg-white border border-[var(--surface-border)] p-5 space-y-4">
        <h2 className="font-serif text-lg font-bold text-[var(--text-main)] flex items-center gap-2">
          <ShoppingBag className="h-5 w-5" style={{ color: 'var(--salon-primary)' }} />
          Produtos recomendados
        </h2>
        <div className="space-y-3">
          {report.productRecommendations.map((rec) => {
            const matched = matchProductsForCategory(
              products,
              rec.category,
              report.hairType.curlPattern,
            );
            return (
              <div
                key={rec.category}
                className="rounded-2xl bg-[var(--surface-bg)] border border-[var(--surface-border)] p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <p className="font-semibold text-base capitalize text-[var(--text-main)]">
                    {rec.category}
                  </p>
                  <span className="text-xs text-[var(--text-muted)]">
                    {rec.frequency}
                  </span>
                </div>
                <p className="text-sm text-[var(--text-main)]">{rec.purpose}</p>
                <p className="text-xs text-[var(--text-muted)]">
                  <strong>O que procurar:</strong>{' '}
                  {rec.characteristicsToLookFor.join(' · ')}
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  <strong>Como usar:</strong> {rec.usage}
                </p>

                {matched.length > 0 ? (
                  <div className="pt-2 space-y-2 border-t border-[var(--surface-border)]">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Do catálogo do salão
                    </p>
                    {matched.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl bg-white border border-[var(--surface-border)] p-3 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <p className="text-sm font-semibold text-[var(--text-main)]">
                            {item.name}
                          </p>
                          <p className="text-xs text-[var(--text-muted)]">
                            {item.brand} · {item.priceTier}
                            {item.soldBySalon ? ' · Vendido no salão' : ''}
                          </p>
                          <a
                            href={
                              item.storeUrl ||
                              `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(`${item.brand} ${item.name}`)}`
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold underline"
                            style={{ color: 'var(--salon-primary)' }}
                          >
                            <ExternalLink className="h-3 w-3" />
                            {item.storeUrl ? 'Ver loja cadastrada' : 'Consultar preço'}
                          </a>
                        </div>
                        {settings.showPrices && item.referencePrice != null && (
                          <div className="text-right shrink-0">
                            <p
                              className="text-sm font-bold"
                              style={{ color: 'var(--salon-primary)' }}
                            >
                              {formatPriceBr(item.referencePrice)}
                            </p>
                            {item.priceDate && (
                              <p className="text-[10px] text-[var(--text-muted)]">
                                Ref. {item.priceDate} (pode variar)
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs italic text-[var(--text-muted)] pt-1">
                    Nenhum item desta categoria cadastrado no catálogo para este
                    tipo de cabelo — exibindo apenas as características a procurar.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Opções naturais */}
      <section className="rounded-2xl bg-white border border-[var(--surface-border)] p-5 space-y-3">
        <h2 className="font-serif text-lg font-bold text-[var(--text-main)] flex items-center gap-2">
          <Leaf className="h-5 w-5" style={{ color: 'var(--salon-primary)' }} />
          Opções naturais e cuidados caseiros
        </h2>
        <div className="space-y-2.5">
          {report.naturalOptions.map((opt) => (
            <div
              key={opt.name}
              className="rounded-xl bg-[var(--surface-bg)] p-3.5 text-sm space-y-1"
            >
              <p className="font-semibold text-[var(--text-main)]">{opt.name}</p>
              <p className="text-[var(--text-muted)]">{opt.howToUse}</p>
              <p className="text-xs text-amber-800">
                <strong>Cautela:</strong> {opt.cautions}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Química */}
      <section className="rounded-2xl bg-white border border-[var(--surface-border)] p-5 space-y-3">
        <h2 className="font-serif text-lg font-bold text-[var(--text-main)] flex items-center gap-2">
          <FlaskConical className="h-5 w-5" style={{ color: 'var(--salon-primary)' }} />
          Orientações de química
        </h2>
        <div className="space-y-2 text-sm text-[var(--text-muted)]">
          <p className="font-semibold text-[var(--text-main)]">
            Para discutir com a profissional:
          </p>
          <ul className="space-y-1">
            {report.chemicalGuidance.recommendedToDiscuss.map((item) => (
              <li key={item}>• {item}</li>
            ))}
          </ul>
          <p className="font-semibold text-[var(--text-main)] pt-2">
            Evitar por enquanto:
          </p>
          <ul className="space-y-1">
            {report.chemicalGuidance.avoidForNow.map((item) => (
              <li key={item}>• {item}</li>
            ))}
          </ul>
        </div>
        {report.chemicalGuidance.patchTestReminder && (
          <p className="text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-3">
            Lembrete obrigatório: sempre realizar teste de mecha e prova de toque
            antes de qualquer procedimento químico.
          </p>
        )}
      </section>

      {/* Cortes sugeridos */}
      <section className="rounded-2xl bg-white border border-[var(--surface-border)] p-5 space-y-3">
        <h2 className="font-serif text-lg font-bold text-[var(--text-main)] flex items-center gap-2">
          <Scissors className="h-5 w-5" style={{ color: 'var(--salon-primary)' }} />
          Cortes que combinam
        </h2>
        <div className="grid sm:grid-cols-2 gap-3">
          {report.haircutSuggestions.map((cut) => (
            <div
              key={cut.name}
              className="rounded-xl bg-[var(--surface-bg)] p-4 space-y-1.5 text-sm"
            >
              <p className="font-semibold text-[var(--text-main)]">{cut.name}</p>
              <p className="text-[var(--text-muted)] leading-relaxed">
                {cut.whyItFits}
              </p>
              <p className="text-xs font-medium text-[var(--salon-primary)]">
                Manutenção: {cut.maintenance}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* O que evitar + Retorno ao salão */}
      <section className="grid sm:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white border border-[var(--surface-border)] p-5 space-y-2.5">
          <h2 className="font-serif text-lg font-bold text-[var(--text-main)]">
            O que evitar
          </h2>
          <ul className="space-y-1.5 text-sm text-[var(--text-muted)]">
            {report.avoid.map((item) => (
              <li key={item}>• {item}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl bg-white border border-[var(--surface-border)] p-5 space-y-2.5">
          <h2 className="font-serif text-lg font-bold text-[var(--text-main)] flex items-center gap-2">
            <Store className="h-5 w-5" style={{ color: 'var(--salon-primary)' }} />
            Retorno ao salão
          </h2>
          <ul className="space-y-1.5 text-sm text-[var(--text-muted)]">
            {report.salonServices.map((srv) => (
              <li key={srv}>• {srv}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Alertas */}
      <section className="rounded-2xl bg-red-50/70 border border-red-200 p-5 space-y-2">
        <h2 className="font-serif text-lg font-bold text-red-900 flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-red-700" />
          Alertas e limites
        </h2>
        <ul className="space-y-1.5 text-sm text-red-900">
          {report.warningSigns.map((w) => (
            <li key={w} className="leading-relaxed">
              • {w}
            </li>
          ))}
        </ul>
      </section>

      {/* Notas da profissional (uso interno, separado) */}
      <section className="no-print rounded-2xl bg-white border border-dashed border-[var(--surface-border)] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowProNotes((v) => !v)}
          className="w-full min-h-[52px] px-5 flex items-center justify-between gap-2 text-sm font-semibold text-[var(--text-main)] cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <Lock className="h-4 w-4 text-[var(--text-muted)]" />
            Notas da profissional (uso interno)
          </span>
          {showProNotes ? (
            <ChevronUp className="h-4 w-4 text-[var(--text-muted)]" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[var(--text-muted)]" />
          )}
        </button>
        {showProNotes && (
          <div className="px-5 pb-5 text-sm text-[var(--text-muted)] leading-relaxed border-t border-[var(--surface-border)] pt-3">
            {report.professionalNotes}
          </div>
        )}
      </section>

      <p className="text-xs text-[var(--text-muted)] text-center leading-relaxed pt-2">
        {settings.reportFooter}
      </p>
    </div>
  );
}
