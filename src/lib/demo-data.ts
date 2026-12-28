import type { AnalysisSummaryItem, ProductItem, SalonSettings } from './types';

export const DEMO_SALON_ID = 'salon-demo-001';

export const INITIAL_SALON_SETTINGS: SalonSettings = {
  salon_id: DEMO_SALON_ID,
  name: 'Hair Club',
  ownerName: 'Camila Andrade',
  tagline: 'Consultoria capilar personalizada',
  whatsapp: '5511999990000',
  primaryColor: '#5B2333',
  secondaryColor: '#C59B76',
  logoUrl: '',
  services: [
    'Hidratação profunda',
    'Cronograma capilar personalizado',
    'Corte visagista',
    'Tratamento de reconstrução',
    'Finalização e definição de cachos',
  ],
  preferredBrands: ['Linha Botânica Exemplo', 'Linha Essencial Exemplo'],
  reportFooter:
    'Este relatório é uma orientação cosmética de apoio à profissional do salão e não substitui diagnóstico médico ou dermatológico.',
  showPrices: true,
};

export const INITIAL_PRODUCTS: ProductItem[] = [
  {
    id: 'prod-1',
    salon_id: DEMO_SALON_ID,
    name: 'Shampoo Hidratação Suave (Exemplo)',
    brand: 'Marca Exemplo A',
    category: 'shampoo',
    hairTypes: ['2A', '2B', '2C', '3A', '3B', '3C'],
    priceTier: 'econômica',
    referencePrice: 34.9,
    priceDate: '2026-12-01',
    soldBySalon: false,
    active: true,
  },
  {
    id: 'prod-2',
    salon_id: DEMO_SALON_ID,
    name: 'Máscara Nutrição Intensa (Exemplo)',
    brand: 'Marca Exemplo B',
    category: 'máscara',
    hairTypes: ['3A', '3B', '3C', '4A', '4B'],
    priceTier: 'intermediária',
    referencePrice: 79.9,
    priceDate: '2026-12-01',
    soldBySalon: true,
    active: true,
  },
  {
    id: 'prod-3',
    salon_id: DEMO_SALON_ID,
    name: 'Leave-in Protetor Térmico (Exemplo)',
    brand: 'Marca Exemplo C',
    category: 'protetor térmico',
    hairTypes: ['1A', '1B', '1C', '2A', '2B', '2C', '3A', '3B'],
    priceTier: 'premium',
    referencePrice: 129.0,
    priceDate: '2026-12-01',
    soldBySalon: true,
    active: true,
  },
];

export const INITIAL_DEMO_ANALYSES: AnalysisSummaryItem[] = [
  {
    id: 'demo-analise-1',
    salon_id: DEMO_SALON_ID,
    clientName: 'Juliana M. (exemplo)',
    curlPattern: '3B',
    confidence: 'média',
    mainGoal: 'Definição de cachos',
    createdAt: '2026-12-26T14:30:00.000Z',
    mode: 'demo',
    status: 'concluida',
  },
  {
    id: 'demo-analise-2',
    salon_id: DEMO_SALON_ID,
    clientName: 'Beatriz S. (exemplo)',
    curlPattern: '2A',
    confidence: 'alta',
    mainGoal: 'Recuperação',
    createdAt: '2026-12-22T10:15:00.000Z',
    mode: 'demo',
    status: 'concluida',
  },
];
