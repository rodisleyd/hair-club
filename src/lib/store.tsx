'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  INITIAL_DEMO_ANALYSES,
  INITIAL_PRODUCTS,
  INITIAL_SALON_SETTINGS,
} from './demo-data';
import type { AnalysisSummaryItem, ProductItem, SalonSettings } from './types';

interface SalonContextValue {
  settings: SalonSettings;
  products: ProductItem[];
  analyses: AnalysisSummaryItem[];
  hydrated: boolean;
  updateSettings: (next: SalonSettings) => void;
  setProducts: (next: ProductItem[]) => void;
  setAnalyses: (next: AnalysisSummaryItem[]) => void;
  resetDemoData: () => void;
}

const STORAGE_KEYS = {
  settings: 'prototipo_salao_settings_v1',
  products: 'prototipo_salao_products_v1',
  analyses: 'prototipo_salao_analyses_v1',
};

const SalonContext = createContext<SalonContextValue | null>(null);

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function SalonProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<SalonSettings>(INITIAL_SALON_SETTINGS);
  const [products, setProductsState] = useState<ProductItem[]>(INITIAL_PRODUCTS);
  const [analyses, setAnalysesState] = useState<AnalysisSummaryItem[]>(INITIAL_DEMO_ANALYSES);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setSettings(safeRead(STORAGE_KEYS.settings, INITIAL_SALON_SETTINGS));
    setProductsState(safeRead(STORAGE_KEYS.products, INITIAL_PRODUCTS));
    setAnalysesState(safeRead(STORAGE_KEYS.analyses, INITIAL_DEMO_ANALYSES));
    setHydrated(true);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--salon-primary', settings.primaryColor || '#5B2333');
    root.style.setProperty('--salon-secondary', settings.secondaryColor || '#C59B76');
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', settings.primaryColor || '#5B2333');
    }
  }, [settings.primaryColor, settings.secondaryColor]);

  const updateSettings = (next: SalonSettings) => {
    setSettings(next);
    try {
      window.localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(next));
    } catch {
      // ignora erro de armazenamento cheio/bloqueado no navegador
    }
  };

  const setProducts = (next: ProductItem[]) => {
    setProductsState(next);
    try {
      window.localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(next));
    } catch {
      // ignora erro de armazenamento cheio/bloqueado no navegador
    }
  };

  const setAnalyses = (next: AnalysisSummaryItem[]) => {
    setAnalysesState(next);
    try {
      window.localStorage.setItem(STORAGE_KEYS.analyses, JSON.stringify(next));
    } catch {
      // ignora erro de armazenamento cheio/bloqueado no navegador
    }
  };

  const resetDemoData = () => {
    updateSettings(INITIAL_SALON_SETTINGS);
    setProducts(INITIAL_PRODUCTS);
    setAnalyses(INITIAL_DEMO_ANALYSES);
  };

  return (
    <SalonContext.Provider
      value={{
        settings,
        products,
        analyses,
        hydrated,
        updateSettings,
        setProducts,
        setAnalyses,
        resetDemoData,
      }}
    >
      {children}
    </SalonContext.Provider>
  );
}

export function useSalon() {
  const ctx = useContext(SalonContext);
  if (!ctx) {
    throw new Error('useSalon deve ser usado dentro de SalonProvider.');
  }
  return ctx;
}
