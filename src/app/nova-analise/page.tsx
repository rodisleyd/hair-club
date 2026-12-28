'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Camera,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useSalon } from '@/lib/store';
import { formatKb, validateAndCompressPhoto } from '@/lib/image-compress';
import { buildDemoReport } from '@/lib/demo-report';
import { saveStoredReport } from '@/lib/reports-storage';
import type { HairReport } from '@/lib/report-schema';
import type {
  HairQuestionnaire,
  PhotoDraft,
  PhotoSlotKey,
} from '@/lib/types';

type Step = 1 | 2 | 3 | 4;

const PHOTO_SLOTS: Array<{
  key: PhotoSlotKey;
  title: string;
  tip: string;
  recommended: boolean;
}> = [
  {
    key: 'costas',
    title: 'Costas / comprimento',
    tip: 'De costas em luz natural, cabelo solto e fundo simples para ver comprimento e volume.',
    recommended: true,
  },
  {
    key: 'lateral',
    title: 'Lateral',
    tip: 'Foto de perfil sem flash, mostrando queda, contorno e frizz ao longo do fio.',
    recommended: false,
  },
  {
    key: 'pontas',
    title: 'Close dos fios / pontas',
    tip: 'Aproxime bem das pontas em boa luz para mostrar brilho, textura e ressecamento.',
    recommended: false,
  },
];

const CHEMICAL_OPTIONS = [
  'Tintura',
  'Descoloração / luzes',
  'Progressiva / alisamento',
  'Henna',
  'Nenhum',
];

const HEAT_OPTIONS = ['Nunca', 'Às vezes', 'Toda semana', 'Quase todo dia'];
const WASH_OPTIONS = ['1–2', '3–4', '5 ou mais'];
const OILINESS_OPTIONS = ['Baixa', 'Normal', 'Alta (fica oleosa rápido)'];
const DRYNESS_OPTIONS = ['Baixo', 'Moderado', 'Alto'];
const BREAKAGE_OPTIONS = ['Não percebo', 'Um pouco', 'Bastante'];
const GOAL_OPTIONS = [
  'Hidratação',
  'Definição de cachos',
  'Volume',
  'Crescimento aparente',
  'Cor',
  'Recuperação',
];
const BUDGET_OPTIONS = [
  'Econômico',
  'Intermediário',
  'Premium',
  'Sem limite definido',
];

const PROCESSING_STAGES = [
  'Preparando fotos e respostas...',
  'Analisando características visíveis e histórico...',
  'Montando estrutura do relatório...',
];

const INITIAL_QUESTIONNAIRE: HairQuestionnaire = {
  chemicalHistory: [],
  lastChemicalTime: '',
  heatFrequency: '',
  washesPerWeek: '',
  rootOiliness: '',
  dryness: '',
  breakageOrHairLoss: '',
  dandruffOrItching: null,
  currentProducts: '',
  mainGoal: 'Hidratação',
  budget: 'Intermediário',
  allergies: '',
};

const STEP_LABELS = ['Cliente', 'Fotos', 'Questionário', 'Processando'];

export default function NovaAnalisePage() {
  const router = useRouter();
  const { settings, analyses, setAnalyses } = useSalon();
  const [step, setStep] = useState<Step>(1);

  // Passo 1: Cliente e consentimento
  const [clientName, setClientName] = useState('');
  const [consentGiven, setConsentGiven] = useState(false);
  const [doNotStorePhotos, setDoNotStorePhotos] = useState(true);

  // Passo 2: Fotos
  const [photos, setPhotos] = useState<Partial<Record<PhotoSlotKey, PhotoDraft>>>({});
  const [photoBusy, setPhotoBusy] = useState<PhotoSlotKey | null>(null);
  const [photoError, setPhotoError] = useState('');

  // Passo 3: Questionário
  const [questionnaire, setQuestionnaire] =
    useState<HairQuestionnaire>(INITIAL_QUESTIONNAIRE);
  const [formError, setFormError] = useState('');

  // Passo 4: Processamento
  const [stageIndex, setStageIndex] = useState(0);
  const [processingState, setProcessingState] = useState<
    'running' | 'ready' | 'error'
  >('running');
  const [processingError, setProcessingError] = useState('');

  const photoList = Object.values(photos).filter(Boolean) as PhotoDraft[];

  const handleSelectPhoto = async (
    slot: PhotoSlotKey,
    label: string,
    file?: File | null,
  ) => {
    if (!file) return;
    setPhotoError('');
    setPhotoBusy(slot);
    try {
      const compressed = await validateAndCompressPhoto(file, slot, label);
      setPhotos((prev) => ({ ...prev, [slot]: compressed }));
    } catch (err) {
      setPhotoError(
        err instanceof Error
          ? err.message
          : 'Não foi possível processar a imagem. Tente novamente.',
      );
    } finally {
      setPhotoBusy(null);
    }
  };

  const handleRemovePhoto = (slot: PhotoSlotKey) => {
    setPhotos((prev) => {
      const next = { ...prev };
      delete next[slot];
      return next;
    });
  };

  const toggleChemical = (option: string) => {
    setQuestionnaire((prev) => {
      if (option === 'Nenhum') {
        return { ...prev, chemicalHistory: ['Nenhum'], lastChemicalTime: '' };
      }
      const withoutNone = prev.chemicalHistory.filter((item) => item !== 'Nenhum');
      const exists = withoutNone.includes(option);
      const next = exists
        ? withoutNone.filter((item) => item !== option)
        : [...withoutNone, option];
      return { ...prev, chemicalHistory: next };
    });
  };

  const persistAndRedirect = (
    mode: 'ai' | 'demo',
    report: HairReport,
    demoReason?: string,
  ) => {
    const id = `analise-${Date.now()}`;
    const displayName = clientName.trim() || 'Cliente (demonstração)';
    const createdAt = new Date().toISOString();

    saveStoredReport({
      id,
      salon_id: settings.salon_id,
      clientName: displayName,
      mainGoal: questionnaire.mainGoal,
      mode,
      demoReason,
      createdAt,
      allergies: questionnaire.allergies.trim() || undefined,
      report,
    });

    setAnalyses([
      {
        id,
        salon_id: settings.salon_id,
        clientName: displayName,
        curlPattern: report.hairType.curlPattern,
        confidence: report.hairType.confidence,
        mainGoal: questionnaire.mainGoal,
        createdAt,
        mode,
        status: 'concluida',
      },
      ...analyses,
    ]);

    router.push(`/relatorio/${id}`);
  };

  const runProcessingPreview = async () => {
    setStep(4);
    setProcessingState('running');
    setProcessingError('');
    setStageIndex(0);

    const t1 = window.setTimeout(() => setStageIndex(1), 650);
    const t2 = window.setTimeout(() => setStageIndex(2), 1300);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientName: clientName.trim(),
          salonServices: settings.services,
          photos: photoList.map((p) => ({
            slot: p.slot,
            label: p.label,
            mimeType: p.mimeType,
            dataUrl: p.dataUrl,
          })),
          questionnaire,
        }),
      });

      window.clearTimeout(t1);
      window.clearTimeout(t2);

      if (!response.ok) {
        throw new Error('Não foi possível falar com o servidor de análise.');
      }

      const data = (await response.json()) as {
        mode: 'ai' | 'demo';
        demoReason?: string;
        report: HairReport;
      };

      setStageIndex(2);
      persistAndRedirect(data.mode, data.report, data.demoReason);
    } catch (err) {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      setProcessingError(
        err instanceof Error
          ? err.message
          : 'Erro inesperado ao processar a análise.',
      );
      setProcessingState('error');
    }
  };

  const goToStep2 = () => {
    setFormError('');
    if (!consentGiven) {
      setFormError(
        'Confirme o consentimento para analisar as fotos antes de continuar.',
      );
      return;
    }
    setStep(2);
  };

  const goToStep3 = () => {
    setPhotoError('');
    if (photoList.length < 1) {
      setPhotoError(
        'Envie pelo menos 1 foto do cabelo (recomendamos 2 ou 3 para uma visão melhor).',
      );
      return;
    }
    setStep(3);
  };

  const submitQuestionnaire = () => {
    setFormError('');
    if (questionnaire.chemicalHistory.length === 0) {
      setFormError('Selecione pelo menos uma opção em Histórico químico.');
      return;
    }
    if (!questionnaire.heatFrequency) {
      setFormError('Informe a frequência de uso de calor.');
      return;
    }
    if (!questionnaire.washesPerWeek) {
      setFormError('Informe quantas vezes lava por semana.');
      return;
    }
    if (!questionnaire.rootOiliness) {
      setFormError('Informe a oleosidade da raiz.');
      return;
    }
    if (!questionnaire.dryness) {
      setFormError('Informe o nível de ressecamento.');
      return;
    }
    if (!questionnaire.breakageOrHairLoss) {
      setFormError('Informe se percebe quebra ou queda.');
      return;
    }
    if (questionnaire.dandruffOrItching === null) {
      setFormError('Responda se há caspa ou coceira.');
      return;
    }
    runProcessingPreview();
  };

  const chipClass = (active: boolean) =>
    `min-h-[44px] px-4 rounded-xl text-sm font-medium border transition active:scale-[0.99] cursor-pointer ${
      active ? 'text-white border-transparent shadow-xs' : 'bg-white border-[var(--surface-border)] text-[var(--text-main)]'
    }`;

  const chipStyle = (active: boolean) =>
    active
      ? { backgroundColor: 'var(--salon-primary)' }
      : undefined;

  const hasChemical =
    questionnaire.chemicalHistory.length > 0 &&
    !questionnaire.chemicalHistory.includes('Nenhum');

  return (
    <div className="space-y-5">
      {/* Cabeçalho e progresso */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[var(--text-main)]">
            Nova análise
          </h1>
          <span className="text-xs font-semibold text-[var(--text-muted)]">
            Passo {step} de 4
          </span>
        </div>

        <ol className="grid grid-cols-4 gap-2" aria-label="Progresso da análise">
          {STEP_LABELS.map((label, idx) => {
            const num = (idx + 1) as Step;
            const done = step > num;
            const active = step === num;
            return (
              <li key={label} className="space-y-1.5">
                <div
                  className="h-1.5 rounded-full transition-colors"
                  style={{
                    backgroundColor:
                      done || active
                        ? 'var(--salon-primary)'
                        : 'var(--surface-border)',
                  }}
                />
                <p
                  className="text-[11px] font-medium truncate"
                  style={{
                    color: active ? 'var(--salon-primary)' : 'var(--text-muted)',
                  }}
                >
                  {label}
                </p>
              </li>
            );
          })}
        </ol>
      </div>

      {/* PASSO 1: Cliente e consentimento */}
      {step === 1 && (
        <section className="rounded-3xl bg-white border border-[var(--surface-border)] p-5 sm:p-7 space-y-5">
          <div>
            <h2 className="font-serif text-xl font-bold text-[var(--text-main)]">
              Dados iniciais e privacidade
            </h2>
            <p className="text-sm text-[var(--text-muted)] mt-1">
              Não é obrigatório usar o nome real da cliente durante a demonstração.
            </p>
          </div>

          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-[var(--text-main)]">
              Nome ou apelido (opcional)
            </span>
            <input
              type="text"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="Ex.: Ana (demonstração)"
              className="w-full min-h-[48px] px-4 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-base text-[var(--text-main)] focus:outline-none focus:ring-2"
            />
          </label>

          <div className="space-y-2">
            <span className="text-sm font-medium text-[var(--text-main)] block">
              Objetivo principal
            </span>
            <div className="flex flex-wrap gap-2">
              {GOAL_OPTIONS.map((goal) => {
                const active = questionnaire.mainGoal === goal;
                return (
                  <button
                    key={goal}
                    type="button"
                    onClick={() =>
                      setQuestionnaire((prev) => ({ ...prev, mainGoal: goal }))
                    }
                    className={chipClass(active)}
                    style={chipStyle(active)}
                  >
                    {goal}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl bg-[var(--surface-bg)] border border-[var(--surface-border)] p-4 space-y-3">
            <div className="flex items-start gap-2.5">
              <ShieldCheck
                className="h-5 w-5 shrink-0 mt-0.5"
                style={{ color: 'var(--salon-primary)' }}
              />
              <div className="text-xs text-[var(--text-muted)] leading-relaxed">
                <p className="font-semibold text-sm text-[var(--text-main)]">
                  Consentimento e LGPD
                </p>
                <p className="mt-0.5">
                  A foto é usada apenas para apoio cosmético à profissional do{' '}
                  {settings.name}. Não realizamos diagnóstico médico.
                </p>
              </div>
            </div>

            <label className="flex items-start gap-3 min-h-[44px] cursor-pointer">
              <input
                type="checkbox"
                checked={consentGiven}
                onChange={(e) => {
                  setConsentGiven(e.target.checked);
                  setFormError('');
                }}
                className="mt-1 h-5 w-5 shrink-0 accent-[var(--salon-primary)]"
              />
              <span className="text-sm text-[var(--text-main)] leading-snug">
                Autorizo o uso das fotos e respostas apenas para esta análise
                capilar. *
              </span>
            </label>

            <label className="flex items-start gap-3 min-h-[44px] cursor-pointer">
              <input
                type="checkbox"
                checked={doNotStorePhotos}
                onChange={(e) => setDoNotStorePhotos(e.target.checked)}
                className="mt-1 h-5 w-5 shrink-0 accent-[var(--salon-primary)]"
              />
              <span className="text-sm text-[var(--text-muted)] leading-snug">
                Não armazenar as fotos após a análise (recomendado no protótipo).
              </span>
            </label>
          </div>

          {formError && (
            <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-800">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <button
            type="button"
            onClick={goToStep2}
            className="w-full min-h-[52px] rounded-2xl text-white font-semibold text-base inline-flex items-center justify-center gap-2 active:scale-[0.99] transition cursor-pointer"
            style={{ backgroundColor: 'var(--salon-primary)' }}
          >
            Continuar para fotos
            <ArrowRight className="h-5 w-5" />
          </button>
        </section>
      )}

      {/* PASSO 2: Fotos guiadas */}
      {step === 2 && (
        <section className="rounded-3xl bg-white border border-[var(--surface-border)] p-5 sm:p-7 space-y-5">
          <div>
            <h2 className="font-serif text-xl font-bold text-[var(--text-main)]">
              Fotos guiadas
            </h2>
            <p className="text-sm text-[var(--text-muted)] mt-1">
              Envie pelo menos <strong>1 foto</strong> (recomendamos 2 ou 3). As
              imagens são otimizadas no próprio celular.
            </p>
          </div>

          <div className="space-y-3">
            {PHOTO_SLOTS.map((slot) => {
              const saved = photos[slot.key];
              const isBusy = photoBusy === slot.key;

              return (
                <div
                  key={slot.key}
                  className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-bg)] p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-base text-[var(--text-main)]">
                        {slot.title}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-relaxed">
                        {slot.tip}
                      </p>
                    </div>
                    <span
                      className="shrink-0 text-[11px] font-semibold px-2 py-0.5 rounded-full"
                      style={{
                        backgroundColor: saved
                          ? 'color-mix(in srgb, var(--salon-primary) 12%, white)'
                          : 'white',
                        color: saved ? 'var(--salon-primary)' : 'var(--text-muted)',
                      }}
                    >
                      {saved ? 'Enviada' : slot.recommended ? 'Principal' : 'Opcional'}
                    </span>
                  </div>

                  {saved ? (
                    <div className="flex items-center gap-3">
                      <img
                        src={saved.dataUrl}
                        alt={slot.title}
                        className="h-24 w-20 rounded-xl object-cover border border-[var(--surface-border)] shrink-0"
                      />
                      <div className="flex-1 min-w-0 space-y-2">
                        <p className="text-xs text-[var(--text-muted)] truncate">
                          {saved.width}×{saved.height}px · {formatKb(saved.sizeBytes)}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <label className="min-h-[40px] px-3 rounded-xl bg-white border border-[var(--surface-border)] text-xs font-semibold text-[var(--text-main)] inline-flex items-center gap-1.5 cursor-pointer">
                            <Camera className="h-4 w-4" />
                            Trocar
                            <input
                              type="file"
                              accept="image/*"
                              className="sr-only"
                              onChange={(e) => {
                                void handleSelectPhoto(
                                  slot.key,
                                  slot.title,
                                  e.target.files?.[0],
                                );
                                e.target.value = '';
                              }}
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => handleRemovePhoto(slot.key)}
                            className="min-h-[40px] px-3 rounded-xl bg-white border border-red-200 text-xs font-semibold text-red-700 inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                            Remover
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <label className="w-full min-h-[52px] rounded-xl bg-white border border-dashed border-[var(--salon-secondary)] flex items-center justify-center gap-2 text-sm font-semibold cursor-pointer active:scale-[0.99] transition"
                      style={{ color: 'var(--salon-primary)' }}
                    >
                      {isBusy ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Otimizando foto...
                        </>
                      ) : (
                        <>
                          <Camera className="h-5 w-5" />
                          Tirar ou escolher foto
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        disabled={isBusy}
                        className="sr-only"
                        onChange={(e) => {
                          void handleSelectPhoto(
                            slot.key,
                            slot.title,
                            e.target.files?.[0],
                          );
                          e.target.value = '';
                        }}
                      />
                    </label>
                  )}
                </div>
              );
            })}
          </div>

          <p className="text-xs text-[var(--text-muted)]">
            A foto mostra curvatura, comprimento, volume, cor e frizz visível — o
            questionário a seguir completa porosidade, histórico químico e couro
            cabeludo.
          </p>

          {photoError && (
            <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-800">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
              <span>{photoError}</span>
            </div>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="min-h-[52px] px-5 rounded-2xl border border-[var(--surface-border)] bg-white text-[var(--text-main)] font-semibold text-sm inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </button>
            <button
              type="button"
              onClick={goToStep3}
              className="flex-1 min-h-[52px] rounded-2xl text-white font-semibold text-base inline-flex items-center justify-center gap-2 cursor-pointer"
              style={{ backgroundColor: 'var(--salon-primary)' }}
            >
              Questionário ({photoList.length}/3)
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </section>
      )}

      {/* PASSO 3: Questionário completo */}
      {step === 3 && (
        <section className="rounded-3xl bg-white border border-[var(--surface-border)] p-5 sm:p-7 space-y-6">
          <div>
            <h2 className="font-serif text-xl font-bold text-[var(--text-main)]">
              Questionário rápido
            </h2>
            <p className="text-sm text-[var(--text-muted)] mt-1">
              Toque nas opções que mais combinam com o cabelo hoje.
            </p>
          </div>

          {/* Histórico químico */}
          <div className="space-y-2">
            <p className="text-sm font-semibold text-[var(--text-main)]">
              1. Histórico químico (pode marcar mais de um)
            </p>
            <div className="flex flex-wrap gap-2">
              {CHEMICAL_OPTIONS.map((opt) => {
                const active = questionnaire.chemicalHistory.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => toggleChemical(opt)}
                    className={chipClass(active)}
                    style={chipStyle(active)}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {hasChemical && (
              <input
                type="text"
                value={questionnaire.lastChemicalTime}
                onChange={(e) =>
                  setQuestionnaire((prev) => ({
                    ...prev,
                    lastChemicalTime: e.target.value,
                  }))
                }
                placeholder="Há quanto tempo foi a última vez? (opcional)"
                className="mt-2 w-full min-h-[46px] px-4 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-sm text-[var(--text-main)]"
              />
            )}
          </div>

          {/* Uso de calor */}
          <div className="space-y-2">
            <p className="text-sm font-semibold text-[var(--text-main)]">
              2. Uso de calor (secador, chapinha, babyliss)
            </p>
            <div className="flex flex-wrap gap-2">
              {HEAT_OPTIONS.map((opt) => {
                const active = questionnaire.heatFrequency === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() =>
                      setQuestionnaire((prev) => ({ ...prev, heatFrequency: opt }))
                    }
                    className={chipClass(active)}
                    style={chipStyle(active)}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Lavagens */}
          <div className="space-y-2">
            <p className="text-sm font-semibold text-[var(--text-main)]">
              3. Lavagens por semana
            </p>
            <div className="flex flex-wrap gap-2">
              {WASH_OPTIONS.map((opt) => {
                const active = questionnaire.washesPerWeek === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() =>
                      setQuestionnaire((prev) => ({ ...prev, washesPerWeek: opt }))
                    }
                    className={chipClass(active)}
                    style={chipStyle(active)}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Oleosidade da raiz */}
          <div className="space-y-2">
            <p className="text-sm font-semibold text-[var(--text-main)]">
              4. Oleosidade da raiz
            </p>
            <div className="flex flex-wrap gap-2">
              {OILINESS_OPTIONS.map((opt) => {
                const active = questionnaire.rootOiliness === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() =>
                      setQuestionnaire((prev) => ({ ...prev, rootOiliness: opt }))
                    }
                    className={chipClass(active)}
                    style={chipStyle(active)}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ressecamento */}
          <div className="space-y-2">
            <p className="text-sm font-semibold text-[var(--text-main)]">
              5. Ressecamento
            </p>
            <div className="flex flex-wrap gap-2">
              {DRYNESS_OPTIONS.map((opt) => {
                const active = questionnaire.dryness === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() =>
                      setQuestionnaire((prev) => ({ ...prev, dryness: opt }))
                    }
                    className={chipClass(active)}
                    style={chipStyle(active)}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quebra / queda */}
          <div className="space-y-2">
            <p className="text-sm font-semibold text-[var(--text-main)]">
              6. Quebra ou queda percebida
            </p>
            <div className="flex flex-wrap gap-2">
              {BREAKAGE_OPTIONS.map((opt) => {
                const active = questionnaire.breakageOrHairLoss === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() =>
                      setQuestionnaire((prev) => ({
                        ...prev,
                        breakageOrHairLoss: opt,
                      }))
                    }
                    className={chipClass(active)}
                    style={chipStyle(active)}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Caspa ou coceira */}
          <div className="space-y-2">
            <p className="text-sm font-semibold text-[var(--text-main)]">
              7. Caspa ou coceira?
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Registrado sem diagnóstico — se sim, vira sinal de alerta no relatório.
            </p>
            <div className="flex gap-2">
              {[
                { label: 'Não', value: false },
                { label: 'Sim', value: true },
              ].map((opt) => {
                const active = questionnaire.dandruffOrItching === opt.value;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() =>
                      setQuestionnaire((prev) => ({
                        ...prev,
                        dandruffOrItching: opt.value,
                      }))
                    }
                    className={chipClass(active)}
                    style={chipStyle(active)}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Orçamento */}
          <div className="space-y-2">
            <p className="text-sm font-semibold text-[var(--text-main)]">
              8. Orçamento para produtos
            </p>
            <div className="flex flex-wrap gap-2">
              {BUDGET_OPTIONS.map((opt) => {
                const active = questionnaire.budget === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() =>
                      setQuestionnaire((prev) => ({ ...prev, budget: opt }))
                    }
                    className={chipClass(active)}
                    style={chipStyle(active)}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Produtos atuais */}
          <label className="block space-y-1.5">
            <span className="text-sm font-semibold text-[var(--text-main)]">
              9. Produtos que usa hoje (opcional)
            </span>
            <textarea
              rows={2}
              value={questionnaire.currentProducts}
              onChange={(e) =>
                setQuestionnaire((prev) => ({
                  ...prev,
                  currentProducts: e.target.value,
                }))
              }
              placeholder="Ex.: shampoo sem sulfato, máscara hidratante..."
              className="w-full p-3.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-sm text-[var(--text-main)]"
            />
          </label>

          {/* Alergias */}
          <label className="block space-y-1.5">
            <span className="text-sm font-semibold text-[var(--text-main)]">
              10. Alergias ou sensibilidades (opcional)
            </span>
            <p className="text-xs text-[var(--text-muted)]">
              Itens informados aqui são tratados como restrição dura nas recomendações.
            </p>
            <input
              type="text"
              value={questionnaire.allergies}
              onChange={(e) =>
                setQuestionnaire((prev) => ({ ...prev, allergies: e.target.value }))
              }
              placeholder="Ex.: fragrância forte, algum ingrediente..."
              className="w-full min-h-[46px] px-4 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-sm text-[var(--text-main)]"
            />
          </label>

          {formError && (
            <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-800">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="min-h-[52px] px-5 rounded-2xl border border-[var(--surface-border)] bg-white text-[var(--text-main)] font-semibold text-sm inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </button>
            <button
              type="button"
              onClick={submitQuestionnaire}
              className="flex-1 min-h-[52px] rounded-2xl text-white font-semibold text-base inline-flex items-center justify-center gap-2 cursor-pointer"
              style={{ backgroundColor: 'var(--salon-primary)' }}
            >
              <Sparkles className="h-5 w-5" />
              Analisar cabelo
            </button>
          </div>
        </section>
      )}

      {/* PASSO 4: Processamento honesto */}
      {step === 4 && (
        <section className="rounded-3xl bg-white border border-[var(--surface-border)] p-6 sm:p-8 text-center space-y-5">
          {processingState === 'running' && (
            <>
              <div
                className="mx-auto h-14 w-14 rounded-2xl flex items-center justify-center"
                style={{
                  backgroundColor:
                    'color-mix(in srgb, var(--salon-primary) 10%, white)',
                  color: 'var(--salon-primary)',
                }}
              >
                <Loader2 className="h-7 w-7 animate-spin" />
              </div>
              <div className="space-y-1.5">
                <h2 className="font-serif text-xl font-bold text-[var(--text-main)]">
                  Analisando sua solicitação
                </h2>
                <p className="text-sm text-[var(--text-muted)]">
                  {PROCESSING_STAGES[stageIndex]}
                </p>
              </div>
              <div className="h-2 rounded-full bg-[var(--surface-bg)] overflow-hidden max-w-xs mx-auto">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${((stageIndex + 1) / PROCESSING_STAGES.length) * 100}%`,
                    backgroundColor: 'var(--salon-primary)',
                  }}
                />
              </div>
            </>
          )}

          {processingState === 'error' && (
            <>
              <AlertCircle className="mx-auto h-12 w-12 text-red-600" />
              <div className="space-y-1.5">
                <h2 className="font-serif text-xl font-bold text-[var(--text-main)]">
                  Não foi possível concluir agora
                </h2>
                <p className="text-sm text-[var(--text-muted)]">
                  {processingError}
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  type="button"
                  onClick={() => void runProcessingPreview()}
                  className="min-h-[48px] px-5 rounded-xl text-white font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                  style={{ backgroundColor: 'var(--salon-primary)' }}
                >
                  <RefreshCw className="h-4 w-4" />
                  Tentar novamente
                </button>
                <button
                  type="button"
                  onClick={() =>
                    persistAndRedirect(
                      'demo',
                      buildDemoReport({
                        clientName: clientName.trim(),
                        questionnaire,
                        salonServices: settings.services,
                      }),
                      'Relatório de exemplo gerado porque a análise em tempo real não respondeu.',
                    )
                  }
                  className="min-h-[48px] px-5 rounded-xl border border-[var(--surface-border)] bg-white text-[var(--text-main)] font-semibold text-sm cursor-pointer"
                >
                  Abrir modo demonstração
                </button>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
