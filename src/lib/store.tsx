'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  INITIAL_DEMO_ANALYSES,
  INITIAL_PRODUCTS,
  INITIAL_SALON_SETTINGS,
} from './demo-data';
import { getSupabaseBrowserClient } from './supabase/client';
import type { AnalysisSummaryItem, ProductItem, SalonSettings } from './types';
import type { StoredAnalysisReport } from './report-schema';
import { saveStoredReport } from './reports-storage';

interface SalonContextValue {
  settings: SalonSettings;
  products: ProductItem[];
  analyses: AnalysisSummaryItem[];
  hydrated: boolean;
  cloudSynced: boolean;
  updateSettings: (next: SalonSettings) => void;
  setProducts: (next: ProductItem[]) => void;
  setAnalyses: (next: AnalysisSummaryItem[]) => void;
  upsertProduct: (item: ProductItem) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  toggleProductActive: (id: string) => Promise<void>;
  saveAnalysisReport: (entry: StoredAnalysisReport) => Promise<string>;
  fetchAnalysisReportById: (id: string) => Promise<StoredAnalysisReport | null>;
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

function mapDbSalon(row: Record<string, unknown>): SalonSettings {
  return {
    salon_id: String(row.id),
    name: String(row.name ?? 'Hair Club'),
    ownerName: String(row.owner_name ?? ''),
    tagline: String(row.tagline ?? 'Consultoria capilar personalizada'),
    whatsapp: String(row.whatsapp ?? ''),
    primaryColor: String(row.primary_color ?? '#5B2333'),
    secondaryColor: String(row.secondary_color ?? '#C59B76'),
    logoUrl: String(row.logo_url ?? ''),
    services: Array.isArray(row.services) ? (row.services as string[]) : [],
    preferredBrands: Array.isArray(row.preferred_brands)
      ? (row.preferred_brands as string[])
      : [],
    reportFooter: String(row.report_footer ?? INITIAL_SALON_SETTINGS.reportFooter),
    showPrices: Boolean(row.show_prices ?? true),
  };
}

function mapDbProduct(row: Record<string, unknown>): ProductItem {
  return {
    id: String(row.id),
    salon_id: String(row.salon_id),
    name: String(row.name),
    brand: String(row.brand),
    category: String(row.category),
    hairTypes: Array.isArray(row.hair_types) ? (row.hair_types as string[]) : [],
    priceTier: (row.price_tier as ProductItem['priceTier']) ?? 'intermediária',
    referencePrice:
      row.reference_price != null ? Number(row.reference_price) : undefined,
    priceDate: row.price_date ? String(row.price_date) : undefined,
    storeUrl: row.store_url ? String(row.store_url) : undefined,
    soldBySalon: Boolean(row.sold_by_salon),
    active: Boolean(row.active),
  };
}

function mapDbAnalysisSummary(row: Record<string, unknown>): AnalysisSummaryItem {
  return {
    id: String(row.id),
    salon_id: String(row.salon_id),
    clientName: String(row.client_name ?? 'Cliente'),
    curlPattern: String(row.curl_pattern ?? ''),
    confidence: (row.confidence as AnalysisSummaryItem['confidence']) ?? 'média',
    mainGoal: String(row.main_goal ?? ''),
    createdAt: String(row.created_at ?? new Date().toISOString()),
    mode: (row.mode as 'demo' | 'ai') ?? 'demo',
    status: 'concluida',
  };
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}

export function SalonProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<SalonSettings>(INITIAL_SALON_SETTINGS);
  const [products, setProductsState] = useState<ProductItem[]>(INITIAL_PRODUCTS);
  const [analyses, setAnalysesState] = useState<AnalysisSummaryItem[]>(
    INITIAL_DEMO_ANALYSES,
  );
  const [hydrated, setHydrated] = useState(false);
  const [cloudSynced, setCloudSynced] = useState(false);

  const loadFromSupabase = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return false;

    const { data: sessionData } = await supabase.auth.getSession();
    const user = sessionData.session?.user;
    if (!user) {
      setCloudSynced(false);
      return false;
    }

    // 1. Procura salão existente do usuário
    let { data: memberRow } = await supabase
      .from('salon_members')
      .select('salon_id')
      .eq('user_id', user.id)
      .limit(1)
      .maybeSingle();

    let salonId = memberRow?.salon_id as string | undefined;

    if (!salonId) {
      // Verifica se já criou um salão como owner
      const { data: ownedSalon } = await supabase
        .from('salons')
        .select('id')
        .eq('owner_id', user.id)
        .limit(1)
        .maybeSingle();

      if (ownedSalon?.id) {
        salonId = String(ownedSalon.id);
      } else {
        const displayName =
          (typeof user.user_metadata?.full_name === 'string' &&
            user.user_metadata.full_name.trim()) ||
          user.email?.split('@')[0] ||
          '';

        const { data: createdSalon, error: salonErr } = await supabase
          .from('salons')
          .insert({
            owner_id: user.id,
            name: INITIAL_SALON_SETTINGS.name,
            owner_name: displayName,
            tagline: INITIAL_SALON_SETTINGS.tagline,
            primary_color: INITIAL_SALON_SETTINGS.primaryColor,
            secondary_color: INITIAL_SALON_SETTINGS.secondaryColor,
            services: INITIAL_SALON_SETTINGS.services,
            preferred_brands: INITIAL_SALON_SETTINGS.preferredBrands,
            report_footer: INITIAL_SALON_SETTINGS.reportFooter,
            show_prices: INITIAL_SALON_SETTINGS.showPrices,
          })
          .select('*')
          .single();

        if (salonErr || !createdSalon) {
          console.error('Erro ao criar salão inicial:', salonErr);
          return false;
        }
        salonId = String(createdSalon.id);

        await supabase.from('salon_members').insert({
          salon_id: salonId,
          user_id: user.id,
          full_name: displayName,
          role: 'admin',
        });

        // Popula produtos iniciais de exemplo no novo salão
        await supabase.from('products').insert(
          INITIAL_PRODUCTS.map((p) => ({
            salon_id: salonId,
            name: p.name,
            brand: p.brand,
            category: p.category,
            hair_types: p.hairTypes,
            price_tier: p.priceTier,
            reference_price: p.referencePrice ?? null,
            price_date: p.priceDate ?? null,
            store_url: p.storeUrl ?? null,
            sold_by_salon: p.soldBySalon,
            active: p.active,
          })),
        );
      }
    }

    // 2. Carrega salão, produtos e análises em paralelo
    const [salonRes, productsRes, analysesRes] = await Promise.all([
      supabase.from('salons').select('*').eq('id', salonId).single(),
      supabase
        .from('products')
        .select('*')
        .eq('salon_id', salonId)
        .order('created_at', { ascending: false }),
      supabase
        .from('analyses')
        .select('id, salon_id, client_name, curl_pattern, confidence, main_goal, mode, created_at')
        .eq('salon_id', salonId)
        .order('created_at', { ascending: false })
        .limit(50),
    ]);

    if (salonRes.data) {
      setSettings(mapDbSalon(salonRes.data as Record<string, unknown>));
    }
    if (productsRes.data) {
      setProductsState(
        productsRes.data.map((r) => mapDbProduct(r as Record<string, unknown>)),
      );
    }
    if (analysesRes.data) {
      setAnalysesState(
        analysesRes.data.map((r) =>
          mapDbAnalysisSummary(r as Record<string, unknown>),
        ),
      );
    }

    setCloudSynced(true);
    return true;
  }, []);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setSettings(safeRead(STORAGE_KEYS.settings, INITIAL_SALON_SETTINGS));
      setProductsState(safeRead(STORAGE_KEYS.products, INITIAL_PRODUCTS));
      setAnalysesState(safeRead(STORAGE_KEYS.analyses, INITIAL_DEMO_ANALYSES));
      setHydrated(true);
      return;
    }

    let active = true;
    (async () => {
      await loadFromSupabase();
      if (active) setHydrated(true);
    })();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        void loadFromSupabase();
      } else {
        setCloudSynced(false);
        setSettings(INITIAL_SALON_SETTINGS);
        setProductsState(INITIAL_PRODUCTS);
        setAnalysesState(INITIAL_DEMO_ANALYSES);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadFromSupabase]);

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
    const supabase = getSupabaseBrowserClient();
    if (supabase && cloudSynced && isUuid(next.salon_id)) {
      void supabase
        .from('salons')
        .update({
          name: next.name,
          owner_name: next.ownerName,
          tagline: next.tagline,
          whatsapp: next.whatsapp,
          primary_color: next.primaryColor,
          secondary_color: next.secondaryColor,
          logo_url: next.logoUrl ?? '',
          services: next.services,
          preferred_brands: next.preferredBrands,
          report_footer: next.reportFooter,
          show_prices: next.showPrices,
          updated_at: new Date().toISOString(),
        })
        .eq('id', next.salon_id);
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(next));
    } catch {
      // ignora erro
    }
  };

  const setProducts = (next: ProductItem[]) => {
    setProductsState(next);
    try {
      window.localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(next));
    } catch {
      // ignora erro
    }
  };

  const setAnalyses = (next: AnalysisSummaryItem[]) => {
    setAnalysesState(next);
    try {
      window.localStorage.setItem(STORAGE_KEYS.analyses, JSON.stringify(next));
    } catch {
      // ignora erro
    }
  };

  const upsertProduct = async (item: ProductItem) => {
    const supabase = getSupabaseBrowserClient();
    if (supabase && cloudSynced && isUuid(settings.salon_id)) {
      const payload = {
        salon_id: settings.salon_id,
        name: item.name,
        brand: item.brand,
        category: item.category,
        hair_types: item.hairTypes,
        price_tier: item.priceTier,
        reference_price: item.referencePrice ?? null,
        price_date: item.priceDate ?? null,
        store_url: item.storeUrl ?? null,
        sold_by_salon: item.soldBySalon,
        active: item.active,
        updated_at: new Date().toISOString(),
      };

      if (isUuid(item.id)) {
        const { data } = await supabase
          .from('products')
          .update(payload)
          .eq('id', item.id)
          .select('*')
          .single();
        if (data) {
          const mapped = mapDbProduct(data as Record<string, unknown>);
          setProductsState((prev) =>
            prev.map((p) => (p.id === mapped.id ? mapped : p)),
          );
        }
      } else {
        const { data } = await supabase
          .from('products')
          .insert(payload)
          .select('*')
          .single();
        if (data) {
          const mapped = mapDbProduct(data as Record<string, unknown>);
          setProductsState((prev) => [mapped, ...prev]);
        }
      }
      return;
    }

    const exists = products.some((p) => p.id === item.id);
    const next = exists
      ? products.map((p) => (p.id === item.id ? item : p))
      : [item, ...products];
    setProducts(next);
  };

  const deleteProduct = async (id: string) => {
    const supabase = getSupabaseBrowserClient();
    if (supabase && cloudSynced && isUuid(id)) {
      await supabase.from('products').delete().eq('id', id);
      setProductsState((prev) => prev.filter((p) => p.id !== id));
      return;
    }
    setProducts(products.filter((p) => p.id !== id));
  };

  const toggleProductActive = async (id: string) => {
    const current = products.find((p) => p.id === id);
    if (!current) return;
    const supabase = getSupabaseBrowserClient();
    if (supabase && cloudSynced && isUuid(id)) {
      const { data } = await supabase
        .from('products')
        .update({ active: !current.active, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select('*')
        .single();
      if (data) {
        const mapped = mapDbProduct(data as Record<string, unknown>);
        setProductsState((prev) =>
          prev.map((p) => (p.id === mapped.id ? mapped : p)),
        );
      }
      return;
    }
    setProducts(
      products.map((p) => (p.id === id ? { ...p, active: !p.active } : p)),
    );
  };

  const saveAnalysisReport = async (
    entry: StoredAnalysisReport,
  ): Promise<string> => {
    const supabase = getSupabaseBrowserClient();
    if (supabase && cloudSynced && isUuid(settings.salon_id)) {
      const { data: sessionData } = await supabase.auth.getSession();
      const { data, error } = await supabase
        .from('analyses')
        .insert({
          salon_id: settings.salon_id,
          created_by: sessionData.session?.user?.id ?? null,
          client_name: entry.clientName,
          main_goal: entry.mainGoal,
          curl_pattern: entry.report.hairType.curlPattern,
          confidence: entry.report.hairType.confidence,
          mode: entry.mode,
          demo_reason: entry.demoReason ?? null,
          allergies: entry.allergies ?? null,
          report_json: entry.report,
        })
        .select('*')
        .single();

      if (!error && data) {
        const summary = mapDbAnalysisSummary(data as Record<string, unknown>);
        setAnalysesState((prev) => [summary, ...prev]);
        return String(data.id);
      }
    }

    // Fallback local
    saveStoredReport(entry);
    setAnalyses([
      {
        id: entry.id,
        salon_id: settings.salon_id,
        clientName: entry.clientName,
        curlPattern: entry.report.hairType.curlPattern,
        confidence: entry.report.hairType.confidence,
        mainGoal: entry.mainGoal,
        createdAt: entry.createdAt,
        mode: entry.mode,
        status: 'concluida',
      },
      ...analyses,
    ]);
    return entry.id;
  };

  const fetchAnalysisReportById = async (
    id: string,
  ): Promise<StoredAnalysisReport | null> => {
    const supabase = getSupabaseBrowserClient();
    if (supabase && cloudSynced && isUuid(id)) {
      const { data } = await supabase
        .from('analyses')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (data) {
        return {
          id: String(data.id),
          salon_id: String(data.salon_id),
          clientName: String(data.client_name ?? 'Cliente'),
          mainGoal: String(data.main_goal ?? ''),
          mode: (data.mode as 'demo' | 'ai') ?? 'demo',
          demoReason: data.demo_reason ? String(data.demo_reason) : undefined,
          createdAt: String(data.created_at ?? new Date().toISOString()),
          allergies: data.allergies ? String(data.allergies) : undefined,
          report: data.report_json as StoredAnalysisReport['report'],
        };
      }
    }
    return null;
  };

  const resetDemoData = () => {
    updateSettings({
      ...INITIAL_SALON_SETTINGS,
      salon_id: settings.salon_id,
    });
    if (!cloudSynced) {
      setProducts(INITIAL_PRODUCTS);
      setAnalyses(INITIAL_DEMO_ANALYSES);
    }
  };

  return (
    <SalonContext.Provider
      value={{
        settings,
        products,
        analyses,
        hydrated,
        cloudSynced,
        updateSettings,
        setProducts,
        setAnalyses,
        upsertProduct,
        deleteProduct,
        toggleProductActive,
        saveAnalysisReport,
        fetchAnalysisReportById,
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
