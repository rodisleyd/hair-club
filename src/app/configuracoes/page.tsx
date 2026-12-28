'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, RotateCcw, Save } from 'lucide-react';
import { useSalon } from '@/lib/store';

const COLOR_PRESETS = [
  { label: 'Bordô & Champagne', primary: '#5B2333', secondary: '#C59B76' },
  { label: 'Verde Oliva & Areia', primary: '#35503F', secondary: '#C7A97B' },
  { label: 'Terracota & Rosé', primary: '#8A3E2D', secondary: '#D9A79C' },
  { label: 'Preto & Dourado', primary: '#1F1B1C', secondary: '#C9A25E' },
  { label: 'Azul Noite & Prata', primary: '#22334F', secondary: '#9AA8BC' },
];

export default function ConfiguracoesPage() {
  const { settings, updateSettings, resetDemoData } = useSalon();
  const [name, setName] = useState(settings.name);
  const [ownerName, setOwnerName] = useState(settings.ownerName);
  const [tagline, setTagline] = useState(settings.tagline);
  const [whatsapp, setWhatsapp] = useState(settings.whatsapp);
  const [primaryColor, setPrimaryColor] = useState(settings.primaryColor);
  const [secondaryColor, setSecondaryColor] = useState(settings.secondaryColor);
  const [logoUrl, setLogoUrl] = useState(settings.logoUrl ?? '');
  const [servicesText, setServicesText] = useState(settings.services.join('\n'));
  const [brandsText, setBrandsText] = useState(
    settings.preferredBrands.join('\n'),
  );
  const [reportFooter, setReportFooter] = useState(settings.reportFooter);
  const [showPrices, setShowPrices] = useState(settings.showPrices);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setName(settings.name);
    setOwnerName(settings.ownerName);
    setTagline(settings.tagline);
    setWhatsapp(settings.whatsapp);
    setPrimaryColor(settings.primaryColor);
    setSecondaryColor(settings.secondaryColor);
    setLogoUrl(settings.logoUrl ?? '');
    setServicesText(settings.services.join('\n'));
    setBrandsText(settings.preferredBrands.join('\n'));
    setReportFooter(settings.reportFooter);
    setShowPrices(settings.showPrices);
  }, [settings]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      ...settings,
      name: name.trim() || 'Hair Club',
      ownerName: ownerName.trim(),
      tagline: tagline.trim() || 'Consultoria capilar personalizada',
      whatsapp: whatsapp.replace(/\D/g, ''),
      primaryColor: primaryColor || '#5B2333',
      secondaryColor: secondaryColor || '#C59B76',
      logoUrl: logoUrl.trim(),
      services: servicesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      preferredBrands: brandsText
        .split('\n')
        .map((b) => b.trim())
        .filter(Boolean),
      reportFooter: reportFooter.trim(),
      showPrices,
    });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 3000);
  };

  return (
    <form onSubmit={handleSave} className="space-y-5">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[var(--text-main)]">
          Personalizar salão
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Troque nome, cores, serviços e preferências. Ao salvar, tudo muda
          imediatamente no aplicativo e no relatório.
        </p>
      </div>

      {saved && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Identidade atualizada em todo o aplicativo!</span>
        </div>
      )}

      <section className="rounded-3xl bg-white border border-[var(--surface-border)] p-5 sm:p-6 space-y-4">
        <h2 className="font-serif text-lg font-bold text-[var(--text-main)]">
          Identidade
        </h2>

        <div className="grid sm:grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[var(--text-main)]">
              Nome do salão
            </span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-sm"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[var(--text-main)]">
              Responsável
            </span>
            <input
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-sm"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[var(--text-main)]">
              Subtítulo curto
            </span>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-sm"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[var(--text-main)]">
              WhatsApp (com DDI + DDD)
            </span>
            <input
              type="tel"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="5511999990000"
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-sm"
            />
          </label>
        </div>

        <label className="block space-y-1">
          <span className="text-xs font-semibold text-[var(--text-main)]">
            URL do logo (opcional)
          </span>
          <input
            type="url"
            value={logoUrl}
            onChange={(e) => setLogoUrl(e.target.value)}
            placeholder="https://... (deixe vazio para usar as iniciais)"
            className="w-full min-h-[46px] px-3.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-sm"
          />
        </label>
      </section>

      <section className="rounded-3xl bg-white border border-[var(--surface-border)] p-5 sm:p-6 space-y-4">
        <h2 className="font-serif text-lg font-bold text-[var(--text-main)]">
          Cores do tema
        </h2>

        <div className="flex flex-wrap gap-2">
          {COLOR_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setPrimaryColor(preset.primary);
                setSecondaryColor(preset.secondary);
              }}
              className="min-h-[40px] px-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
            >
              <span
                className="h-4 w-4 rounded-full border border-black/10"
                style={{ backgroundColor: preset.primary }}
              />
              <span
                className="h-4 w-4 rounded-full border border-black/10 -ml-3"
                style={{ backgroundColor: preset.secondary }}
              />
              {preset.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[var(--text-main)]">
              Cor primária
            </span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="h-11 w-14 rounded-lg border border-[var(--surface-border)] bg-white cursor-pointer"
              />
              <input
                type="text"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="flex-1 min-w-0 min-h-[44px] px-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-sm font-mono"
              />
            </div>
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[var(--text-main)]">
              Cor secundária
            </span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={secondaryColor}
                onChange={(e) => setSecondaryColor(e.target.value)}
                className="h-11 w-14 rounded-lg border border-[var(--surface-border)] bg-white cursor-pointer"
              />
              <input
                type="text"
                value={secondaryColor}
                onChange={(e) => setSecondaryColor(e.target.value)}
                className="flex-1 min-w-0 min-h-[44px] px-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-sm font-mono"
              />
            </div>
          </label>
        </div>
      </section>

      <section className="rounded-3xl bg-white border border-[var(--surface-border)] p-5 sm:p-6 space-y-4">
        <h2 className="font-serif text-lg font-bold text-[var(--text-main)]">
          Serviços, marcas e relatório
        </h2>

        <label className="block space-y-1">
          <span className="text-xs font-semibold text-[var(--text-main)]">
            Serviços oferecidos (um por linha)
          </span>
          <textarea
            rows={4}
            value={servicesText}
            onChange={(e) => setServicesText(e.target.value)}
            className="w-full p-3.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-sm"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-xs font-semibold text-[var(--text-main)]">
            Marcas preferidas (uma por linha)
          </span>
          <textarea
            rows={2}
            value={brandsText}
            onChange={(e) => setBrandsText(e.target.value)}
            className="w-full p-3.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-sm"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-xs font-semibold text-[var(--text-main)]">
            Rodapé do relatório
          </span>
          <textarea
            rows={3}
            value={reportFooter}
            onChange={(e) => setReportFooter(e.target.value)}
            className="w-full p-3.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-sm"
          />
        </label>

        <label className="flex items-center gap-3 min-h-[44px] cursor-pointer">
          <input
            type="checkbox"
            checked={showPrices}
            onChange={(e) => setShowPrices(e.target.checked)}
            className="h-5 w-5 accent-[var(--salon-primary)]"
          />
          <span className="text-sm font-medium text-[var(--text-main)]">
            Mostrar preços de referência no catálogo e no relatório
          </span>
        </label>
      </section>

      <div className="flex flex-col sm:flex-row gap-3">
        <button
          type="submit"
          className="flex-1 min-h-[52px] rounded-2xl text-white font-semibold text-base inline-flex items-center justify-center gap-2 cursor-pointer"
          style={{ backgroundColor: 'var(--salon-primary)' }}
        >
          <Save className="h-5 w-5" />
          Salvar e aplicar agora
        </button>

        <button
          type="button"
          onClick={() => {
            resetDemoData();
            setSaved(true);
            window.setTimeout(() => setSaved(false), 2500);
          }}
          className="min-h-[52px] px-5 rounded-2xl border border-[var(--surface-border)] bg-white text-[var(--text-main)] font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
          Restaurar exemplo
        </button>
      </div>
    </form>
  );
}
