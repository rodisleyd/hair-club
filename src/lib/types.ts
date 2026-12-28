export type PriceTier = 'econômica' | 'intermediária' | 'premium';

export interface SalonSettings {
  salon_id: string;
  name: string;
  ownerName: string;
  tagline: string;
  whatsapp: string;
  primaryColor: string;
  secondaryColor: string;
  logoUrl?: string;
  services: string[];
  preferredBrands: string[];
  reportFooter: string;
  showPrices: boolean;
}

export interface ProductItem {
  id: string;
  salon_id: string;
  name: string;
  brand: string;
  category: string;
  hairTypes: string[];
  priceTier: PriceTier;
  referencePrice?: number;
  priceDate?: string;
  storeUrl?: string;
  soldBySalon: boolean;
  active: boolean;
}

export interface ClientProfile {
  id: string;
  salon_id: string;
  name: string;
  mainGoal: string;
  createdAt: string;
}

export interface AnalysisSummaryItem {
  id: string;
  salon_id: string;
  clientName: string;
  curlPattern: string;
  confidence: 'alta' | 'média' | 'baixa';
  mainGoal: string;
  createdAt: string;
  mode: 'demo' | 'ai';
  status: 'concluida';
}

export type PhotoSlotKey = 'costas' | 'lateral' | 'pontas';

export interface PhotoDraft {
  slot: PhotoSlotKey;
  label: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  dataUrl: string;
}

export interface HairQuestionnaire {
  chemicalHistory: string[];
  lastChemicalTime: string;
  heatFrequency: string;
  washesPerWeek: string;
  rootOiliness: string;
  dryness: string;
  breakageOrHairLoss: string;
  dandruffOrItching: boolean | null;
  currentProducts: string;
  mainGoal: string;
  budget: string;
  allergies: string;
}

export interface PendingAnalysisDraft {
  salon_id: string;
  clientName: string;
  consentGiven: boolean;
  doNotStorePhotos: boolean;
  photos: PhotoDraft[];
  questionnaire: HairQuestionnaire;
  createdAt: string;
}
