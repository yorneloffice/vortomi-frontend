import type { Id, OrderLine, Product, ProductVariant, SaleUnit } from '../../shared/api/models';
import { formatAmount, parsePriceCents } from '../../shared/format/money';
import { formatNumber, parseQuantity } from '../inventory/sale-units';

/** One product of «Qué compró» as it is being typed. */
export interface PurchaseDraft {
  variantId: Id | null;
  name: string;
  quantity: string;
  price: string;
  saleUnit: SaleUnit;
}

/** A product of the inventory as «Producto» offers it. */
export interface PurchaseOption {
  variantId: Id;
  name: string;
  priceCents: number;
  saleUnit: SaleUnit;
}

export const emptyDraft = (): PurchaseDraft => ({ variantId: null, name: '', quantity: '1', price: '', saleUnit: 'unit' });

const priceText = (cents: number) => formatAmount(cents / 100, 'USD').replace(/[^\d.,]/g, '');

export const draftOf = (line: OrderLine): PurchaseDraft => ({
  variantId: line.variantId ?? null,
  name: line.name,
  quantity: formatNumber(line.quantity),
  price: priceText(line.unitPriceCents),
  saleUnit: line.saleUnit,
});

/** Choosing from the inventory brings its unit and today's price (it can be changed to what was agreed). */
export const withOption = (draft: PurchaseDraft, option: PurchaseOption): PurchaseDraft => ({
  ...draft,
  variantId: option.variantId,
  name: option.name,
  saleUnit: option.saleUnit,
  price: priceText(option.priceCents),
});

/** Typing another name lets go of the inventory's product. */
export const withName = (draft: PurchaseDraft, name: string): PurchaseDraft =>
  name === draft.name ? draft : { ...draft, name, ...(draft.variantId ? { variantId: null, saleUnit: 'unit' as const } : {}) };

/** The line to save, or null while something is missing. */
export function lineOf(draft: PurchaseDraft): OrderLine | null {
  const name = draft.name.trim();
  const quantity = parseQuantity(draft.quantity, draft.saleUnit);
  const unitPriceCents = parsePriceCents(draft.price);
  if (!name || quantity === null || quantity <= 0 || unitPriceCents === null) return null;
  return { variantId: draft.variantId, name, quantity, saleUnit: draft.saleUnit, unitPriceCents };
}

/** Every line, or null while one is incomplete. */
export function linesOf(drafts: readonly PurchaseDraft[]): OrderLine[] | null {
  const lines = drafts.map(lineOf);
  return lines.length && lines.every((l) => l !== null) ? lines : null;
}

/** "Franela" when it has one version; "Franela · M / Rojo" when it has several. */
export const optionsFrom = (items: readonly { product: Product; variants: readonly ProductVariant[] }[]): PurchaseOption[] =>
  items
    .filter(({ product }) => product.active)
    .flatMap(({ product, variants }) =>
      variants.map((v) => ({
        variantId: v.id,
        name: (variants.length > 1 ? `${product.name} · ${v.name}` : product.name).slice(0, 120),
        priceCents: v.priceCents,
        saleUnit: product.saleUnit,
      })),
    );
