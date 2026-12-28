'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Pencil,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useSalon } from '@/lib/store';
import type { PriceTier, ProductItem } from '@/lib/types';

const CATEGORIES = [
  'shampoo',
  'condicionador',
  'máscara',
  'leave-in',
  'óleo finalizador',
  'protetor térmico',
];

const HAIR_TYPES = ['1A', '1B', '1C', '2A', '2B', '2C', '3A', '3B', '3C', '4A', '4B', '4C'];

const TIERS: PriceTier[] = ['econômica', 'intermediária', 'premium'];

interface FormState {
  id: string | null;
  name: string;
  brand: string;
  category: string;
  hairTypes: string[];
  priceTier: PriceTier;
  referencePrice: string;
  priceDate: string;
  storeUrl: string;
  soldBySalon: boolean;
  active: boolean;
}

function emptyForm(): FormState {
  return {
    id: null,
    name: '',
    brand: '',
    category: 'shampoo',
    hairTypes: [],
    priceTier: 'intermediária',
    referencePrice: '',
    priceDate: new Date().toISOString().slice(0, 10),
    storeUrl: '',
    soldBySalon: false,
    active: true,
  };
}

function formatPriceBr(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

function buildSearchUrl(product: ProductItem): string {
  const query = `${product.brand} ${product.name}`.trim();
  return `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(query)}`;
}

export default function CatalogoPage() {
  const { settings, products, setProducts } = useSalon();
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const openCreate = () => {
    setForm(emptyForm());
    setError('');
    setFormOpen(true);
  };

  const openEdit = (item: ProductItem) => {
    setForm({
      id: item.id,
      name: item.name,
      brand: item.brand,
      category: item.category,
      hairTypes: item.hairTypes,
      priceTier: item.priceTier,
      referencePrice:
        item.referencePrice != null ? String(item.referencePrice) : '',
      priceDate: item.priceDate ?? new Date().toISOString().slice(0, 10),
      storeUrl: item.storeUrl ?? '',
      soldBySalon: item.soldBySalon,
      active: item.active,
    });
    setError('');
    setFormOpen(true);
  };

  const toggleHairType = (ht: string) => {
    setForm((prev) => ({
      ...prev,
      hairTypes: prev.hairTypes.includes(ht)
        ? prev.hairTypes.filter((x) => x !== ht)
        : [...prev.hairTypes, ht],
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim() || !form.brand.trim()) {
      setError('Informe o nome e a marca do produto.');
      return;
    }

    const parsedPrice = form.referencePrice.trim()
      ? Number(form.referencePrice.replace(',', '.'))
      : undefined;

    if (
      parsedPrice !== undefined &&
      (!Number.isFinite(parsedPrice) || parsedPrice < 0)
    ) {
      setError('Preço de referência inválido.');
      return;
    }

    const item: ProductItem = {
      id: form.id ?? `prod-${Date.now()}`,
      salon_id: settings.salon_id,
      name: form.name.trim(),
      brand: form.brand.trim(),
      category: form.category,
      hairTypes: form.hairTypes,
      priceTier: form.priceTier,
      referencePrice: parsedPrice,
      priceDate: parsedPrice !== undefined ? form.priceDate || undefined : undefined,
      storeUrl: form.storeUrl.trim() || undefined,
      soldBySalon: form.soldBySalon,
      active: form.active,
    };

    const next = form.id
      ? products.map((p) => (p.id === form.id ? item : p))
      : [item, ...products];

    setProducts(next);
    setFormOpen(false);
    setFeedback(form.id ? 'Produto atualizado.' : 'Produto adicionado ao catálogo.');
    window.setTimeout(() => setFeedback(''), 2500);
  };

  const toggleActive = (id: string) => {
    setProducts(
      products.map((p) => (p.id === id ? { ...p, active: !p.active } : p)),
    );
  };

  const handleDelete = (id: string) => {
    setProducts(products.filter((p) => p.id !== id));
    setFeedback('Produto removido.');
    window.setTimeout(() => setFeedback(''), 2500);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[var(--text-main)]">
            Catálogo do salão
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Produtos ativos aparecem automaticamente no relatório. Preços são
            exibidos apenas quando cadastrados, sempre com data de referência.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="min-h-[48px] px-5 rounded-2xl text-white font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
          style={{ backgroundColor: 'var(--salon-primary)' }}
        >
          <Plus className="h-5 w-5" />
          Novo produto
        </button>
      </div>

      {feedback && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {formOpen && (
        <form
          onSubmit={handleSave}
          className="rounded-3xl bg-white border border-[var(--surface-border)] p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif text-xl font-bold text-[var(--text-main)]">
              {form.id ? 'Editar produto' : 'Adicionar produto'}
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="p-2 text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
              aria-label="Fechar formulário"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[var(--text-main)]">
                Nome do produto *
              </span>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ex.: Máscara Hidratação Suave"
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-sm"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[var(--text-main)]">
                Marca *
              </span>
              <input
                type="text"
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                placeholder="Ex.: Linha Exemplo"
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-sm"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[var(--text-main)]">
                Categoria
              </span>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-sm capitalize"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[var(--text-main)]">
                Faixa de preço
              </span>
              <select
                value={form.priceTier}
                onChange={(e) =>
                  setForm({ ...form, priceTier: e.target.value as PriceTier })
                }
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-sm capitalize"
              >
                {TIERS.map((tier) => (
                  <option key={tier} value={tier}>
                    {tier}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[var(--text-main)]">
                Preço de referência (opcional)
              </span>
              <input
                type="text"
                inputMode="decimal"
                value={form.referencePrice}
                onChange={(e) =>
                  setForm({ ...form, referencePrice: e.target.value })
                }
                placeholder="Ex.: 79,90"
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-sm"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[var(--text-main)]">
                Data da consulta do preço
              </span>
              <input
                type="date"
                value={form.priceDate}
                onChange={(e) => setForm({ ...form, priceDate: e.target.value })}
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-sm"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[var(--text-main)]">
              Loja / link (opcional)
            </span>
            <input
              type="url"
              value={form.storeUrl}
              onChange={(e) => setForm({ ...form, storeUrl: e.target.value })}
              placeholder="https://..."
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-sm"
            />
          </label>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[var(--text-main)]">
              Tipos de cabelo indicados (deixe vazio para todos)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {HAIR_TYPES.map((ht) => {
                const selected = form.hairTypes.includes(ht);
                return (
                  <button
                    key={ht}
                    type="button"
                    onClick={() => toggleHairType(ht)}
                    className="min-h-[36px] px-3 rounded-lg text-xs font-semibold border cursor-pointer"
                    style={
                      selected
                        ? {
                            backgroundColor: 'var(--salon-primary)',
                            color: '#fff',
                            borderColor: 'transparent',
                          }
                        : {
                            backgroundColor: '#fff',
                            color: 'var(--text-main)',
                            borderColor: 'var(--surface-border)',
                          }
                    }
                  >
                    {ht}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap gap-5 pt-1">
            <label className="inline-flex items-center gap-2 text-sm text-[var(--text-main)] cursor-pointer">
              <input
                type="checkbox"
                checked={form.soldBySalon}
                onChange={(e) =>
                  setForm({ ...form, soldBySalon: e.target.checked })
                }
                className="h-5 w-5 accent-[var(--salon-primary)]"
              />
              Vendido pelo salão (priorizar no relatório)
            </label>

            <label className="inline-flex items-center gap-2 text-sm text-[var(--text-main)] cursor-pointer">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
                className="h-5 w-5 accent-[var(--salon-primary)]"
              />
              Ativo no catálogo
            </label>
          </div>

          {error && (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex gap-3 pt-1">
            <button
              type="submit"
              className="min-h-[48px] px-6 rounded-xl text-white font-semibold text-sm cursor-pointer"
              style={{ backgroundColor: 'var(--salon-primary)' }}
            >
              Salvar produto
            </button>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="min-h-[48px] px-5 rounded-xl border border-[var(--surface-border)] bg-white text-sm font-semibold text-[var(--text-main)] cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {products.length === 0 ? (
        <div className="rounded-3xl bg-white border border-dashed border-[var(--surface-border)] p-8 text-center space-y-3">
          <ShoppingBag className="mx-auto h-10 w-10 text-[var(--text-muted)]" />
          <p className="font-semibold text-[var(--text-main)]">
            Nenhum produto cadastrado
          </p>
          <p className="text-sm text-[var(--text-muted)]">
            Cadastre os produtos do salão para eles aparecerem no relatório.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {products.map((item) => (
            <article
              key={item.id}
              className={`rounded-2xl bg-white border border-[var(--surface-border)] p-4 sm:p-5 space-y-3 transition ${
                item.active ? '' : 'opacity-65'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-base text-[var(--text-main)]">
                      {item.name}
                    </h3>
                    {item.soldBySalon && (
                      <span
                        className="text-[11px] font-semibold px-2 py-0.5 rounded-full text-white"
                        style={{ backgroundColor: 'var(--salon-primary)' }}
                      >
                        Venda do salão
                      </span>
                    )}
                    {!item.active && (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-stone-200 text-stone-700">
                        Inativo
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[var(--text-muted)] mt-0.5">
                    {item.brand} · <span className="capitalize">{item.category}</span> ·{' '}
                    <span className="capitalize">{item.priceTier}</span>
                  </p>
                  <p className="text-xs text-[var(--text-muted)] mt-1">
                    Cabelos:{' '}
                    {item.hairTypes.length > 0
                      ? item.hairTypes.join(', ')
                      : 'Todos os tipos'}
                  </p>
                </div>

                {settings.showPrices && item.referencePrice != null && (
                  <div className="text-right shrink-0">
                    <p
                      className="text-base font-bold"
                      style={{ color: 'var(--salon-primary)' }}
                    >
                      {formatPriceBr(item.referencePrice)}
                    </p>
                    {item.priceDate && (
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Ref. {item.priceDate}
                      </p>
                    )}
                    <p className="text-[10px] text-[var(--text-muted)]">
                      Pode variar
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <a
                  href={item.storeUrl || buildSearchUrl(item)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] px-3.5 rounded-xl bg-[var(--surface-bg)] border border-[var(--surface-border)] text-xs font-semibold text-[var(--text-main)] inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  {item.storeUrl ? 'Ver loja cadastrada' : 'Consultar preço'}
                </a>

                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="min-h-[40px] px-3.5 rounded-xl bg-white border border-[var(--surface-border)] text-xs font-semibold text-[var(--text-main)] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Editar
                </button>

                <button
                  type="button"
                  onClick={() => toggleActive(item.id)}
                  className="min-h-[40px] px-3.5 rounded-xl bg-white border border-[var(--surface-border)] text-xs font-semibold text-[var(--text-main)] cursor-pointer"
                >
                  {item.active ? 'Desativar' : 'Ativar'}
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  className="min-h-[40px] px-3.5 rounded-xl bg-white border border-red-200 text-xs font-semibold text-red-700 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Excluir
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
