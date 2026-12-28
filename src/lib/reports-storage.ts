import { buildDemoReport } from './demo-report';
import type { StoredAnalysisReport } from './report-schema';

const REPORTS_KEY = 'prototipo_salao_reports_v1';

export function readStoredReports(): Record<string, StoredAnalysisReport> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(REPORTS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, StoredAnalysisReport>;
  } catch {
    return {};
  }
}

export function saveStoredReport(entry: StoredAnalysisReport): void {
  if (typeof window === 'undefined') return;
  try {
    const current = readStoredReports();
    current[entry.id] = entry;
    window.localStorage.setItem(REPORTS_KEY, JSON.stringify(current));
  } catch {
    // ignora erro de armazenamento cheio/bloqueado
  }
}

export function getStoredReportById(
  id: string,
  salonId: string,
  salonServices?: string[],
): StoredAnalysisReport | null {
  const all = readStoredReports();
  if (all[id]) return all[id];

  // Fallback para os exemplos iniciais do histórico de demonstração
  if (id === 'demo-analise-1') {
    return {
      id,
      salon_id: salonId,
      clientName: 'Juliana M. (exemplo)',
      mainGoal: 'Definição de cachos',
      mode: 'demo',
      demoReason: 'Relatório fictício de demonstração para apresentação inicial.',
      createdAt: '2026-12-26T14:30:00.000Z',
      report: buildDemoReport({
        clientName: 'Juliana M. (exemplo)',
        curlPatternOverride: '3B',
        confidenceOverride: 'média',
        salonServices,
        questionnaire: {
          mainGoal: 'Definição de cachos',
          dryness: 'Moderado',
          rootOiliness: 'Normal',
          breakageOrHairLoss: 'Um pouco',
          washesPerWeek: '1–2',
          chemicalHistory: ['Nenhum'],
          dandruffOrItching: false,
          budget: 'Intermediário',
        },
      }),
    };
  }

  if (id === 'demo-analise-2') {
    return {
      id,
      salon_id: salonId,
      clientName: 'Beatriz S. (exemplo)',
      mainGoal: 'Recuperação',
      mode: 'demo',
      demoReason: 'Relatório fictício de demonstração para apresentação inicial.',
      createdAt: '2026-12-22T10:15:00.000Z',
      report: buildDemoReport({
        clientName: 'Beatriz S. (exemplo)',
        curlPatternOverride: '2A',
        confidenceOverride: 'alta',
        salonServices,
        questionnaire: {
          mainGoal: 'Recuperação',
          dryness: 'Alto',
          rootOiliness: 'Alta (fica oleosa rápido)',
          breakageOrHairLoss: 'Um pouco',
          heatFrequency: 'Toda semana',
          washesPerWeek: '3–4',
          chemicalHistory: ['Descoloração / luzes'],
          dandruffOrItching: false,
          budget: 'Intermediário',
        },
      }),
    };
  }

  return null;
}
