import { formatAmount } from '../../shared/format/money';
import type { MenuOption } from '../../shared/ui/select-menu';
import type { CatalogAddress, CatalogConnection, CatalogField, CatalogFields, CatalogTest } from './catalog-source.models';

/** The form's address part. `keepKey`: the stored key stays and is not shown. */
export interface AddressDraft {
  url: string;
  keepKey: boolean;
  key: string;
}

/** The fields part: null until chosen (the currency is never guessed). */
export type FieldsDraft = { [K in keyof CatalogFields]: CatalogFields[K] | null };

/** «No la tengo» in the optional menus. */
export const NONE = '';

export const CURRENCY_OPTIONS: MenuOption[] = [
  { value: 'USD', label: 'Dólares (USD)' },
  { value: 'VES', label: 'Bolívares (Bs)' },
];

/** The request for an address, or what to fix first. */
export function toAddress(draft: AddressDraft): CatalogAddress | string {
  const url = draft.url.trim();
  if (!url) return 'Pega la dirección donde están los productos.';
  if (!/^https:\/\/\S+$/i.test(url)) return 'La dirección debe empezar por https:// y no llevar espacios.';
  if (draft.keepKey) return { url };
  const key = draft.key.trim();
  if (/\s/.test(key.replace(/^bearer\s+/i, ''))) return 'La clave no lleva espacios. Cópiala de nuevo completa.';
  return { url, apiKey: key || null };
}

const NOT_IN_API: MenuOption = { value: NONE, label: 'Mi API no trae este dato' };
const CALCULATED: MenuOption = { value: NONE, label: 'Calcularlo con la tasa' };

/** One menu entry per field: a real value first, which anyone recognizes, and under it the name the API gives it. */
function optionsOf(fields: CatalogField[]): MenuOption[] {
  return fields.map((f) => ({ value: f.path, label: f.samples.find((s) => s.text)?.text ?? 'Sin ejemplo', note: `viene de ${f.path}` }));
}

export interface FieldMenus {
  name: MenuOption[];
  price: MenuOption[];
  stock: MenuOption[];
  /** Null: the API has no yes/no field, so it is not asked. */
  available: MenuOption[] | null;
}

export function fieldMenus(test: CatalogTest): FieldMenus {
  const numbers = test.fields.filter((f) => f.kind === 'number');
  const flags = test.fields.filter((f) => f.kind === 'boolean');
  return {
    name: optionsOf(test.fields.filter((f) => f.kind !== 'boolean')),
    price: optionsOf(numbers),
    stock: [NOT_IN_API, ...optionsOf(numbers)],
    available: flags.length ? [NOT_IN_API, ...optionsOf(flags)] : null,
  };
}

/** «Más datos»: each menu is null when the API has nothing for it. */
export interface ExtraMenus {
  rate: MenuOption[] | null;
  otherPrice: MenuOption[] | null;
  detail: MenuOption[] | null;
}

/** The optional fields this API could give; null when it has none, and nothing is shown. */
export function extraMenus(test: CatalogTest, fields: FieldsDraft): ExtraMenus | null {
  const menu = (found: CatalogField[], none = NOT_IN_API) => (found.length ? [none, ...optionsOf(found)] : null);
  const menus = {
    rate: menu(test.general),
    otherPrice: fields.rate && fields.currency ? menu(test.fields.filter((f) => f.kind === 'number' && f.path !== fields.price), CALCULATED) : null,
    detail: menu(test.fields.filter((f) => f.path !== fields.name && (f.kind === 'text' || f.path === test.suggestion.detail || f.path === fields.detail))),
  };
  return menus.rate || menus.detail ? menus : null;
}

export const otherCurrency = (currency: CatalogFields['currency']) => (currency === 'USD' ? 'VES' : 'USD');
export const otherPriceLabel = (currency: CatalogFields['currency'] | null) => (currency === 'VES' ? 'Precio en dólares' : 'Precio en bolívares');

/** A change in the form. The second price belongs to one price, one currency and one rate: without them it is asked again. */
export function withChange(fields: FieldsDraft, change: Partial<FieldsDraft>): FieldsDraft {
  const next = { ...fields, ...change };
  const same = next.price === fields.price && next.currency === fields.currency && next.rate !== null;
  return same ? next : { ...next, otherPrice: null };
}

/** «Más datos» closed: what of it is in use. */
export function extrasInUse(fields: FieldsDraft): string {
  const names = [fields.rate && 'tasa del día', fields.otherPrice && otherPriceLabel(fields.currency).toLowerCase(), fields.detail && 'tipo o detalle'].filter((n) => !!n) as string[];
  if (!names.length) return 'Opcionales. Tu API trae otros datos que pueden servir.';
  return `En uso: ${new Intl.ListFormat('es').format(names)}.`;
}

/** What the form starts with after a test: what was saved, where the API still has it; else what was recognized. */
export function startingFields(test: CatalogTest, saved: CatalogFields | null): FieldsDraft {
  const known = new Set(test.fields.map((f) => f.path));
  if (!saved || !known.has(saved.name) || !known.has(saved.price)) return { ...test.suggestion };
  const still = (path: string | null) => (path !== null && known.has(path) ? path : null);
  const rate = test.general.some((f) => f.path === saved.rate) ? saved.rate : null;
  return { ...saved, stock: still(saved.stock), available: still(saved.available), detail: still(saved.detail), rate, otherPrice: rate && still(saved.otherPrice) };
}

/** The fields ready to save, or null while something is missing. */
export function completeFields(draft: FieldsDraft): CatalogFields | null {
  const { name, price, currency } = draft;
  return name && price && currency ? { ...draft, name, price, currency } : null;
}

export interface PreviewRow {
  name: string;
  price: string;
  /** In the other currency, when the API gives it or its rate; null: it depends on the company's rate. */
  otherPrice: string | null;
  /** «Talla M · Quedan 8» */
  about: string;
  /** Whether the agent would offer it. */
  offered: boolean;
}

/** «Así lo verá tu agente»: the first products with the chosen fields; those without a name or price are left out, as the agent does. */
export function previewRows(test: CatalogTest, fields: CatalogFields): PreviewRow[] {
  const samples = (path: string | null) => test.fields.find((f) => f.path === path)?.samples ?? [];
  const [names, prices, stocks, flags, details, others] = [samples(fields.name), samples(fields.price), samples(fields.stock), samples(fields.available), samples(fields.detail), samples(fields.otherPrice)];
  const rate = rateOf(test, fields);
  return names.flatMap(({ text: name }, i) => {
    const price = prices[i]?.amount ?? null;
    if (!name || price === null || price <= 0) return [];
    const stock = stocks[i]?.amount ?? null;
    const hidden = flags[i]?.text === 'No';
    const offered = !hidden && (stock === null || stock > 0);
    const availability = hidden ? 'No disponible' : stock === null ? 'Disponible' : stock > 0 ? `Quedan ${new Intl.NumberFormat('es-VE').format(stock)}` : 'Agotado';
    const other = others[i]?.amount || (rate && (fields.currency === 'USD' ? price * rate : price / rate));
    const about = [details[i]?.text, availability].filter(Boolean).join(' · ');
    return [{ name, price: formatAmount(price, fields.currency), otherPrice: other ? formatAmount(other, otherCurrency(fields.currency)) : null, about, offered }];
  });
}

/** The system's rate with the chosen field; null when none is chosen. */
export function rateOf(test: CatalogTest, fields: Pick<CatalogFields, 'rate'>): number | null {
  return test.general.find((f) => f.path === fields.rate)?.samples[0]?.amount || null;
}

/** The saved connection in read mode: label and value pairs. */
export function savedFacts(connection: CatalogConnection): { label: string; value: string }[] {
  const { fields } = connection;
  return [
    { label: 'Dirección', value: connection.url },
    { label: 'Clave de acceso', value: connection.hasKey ? 'Guardada y cifrada' : 'Sin clave (API pública)' },
    { label: 'Nombre', value: `viene de ${fields.name}` },
    { label: 'Precio', value: `viene de ${fields.price}, en ${fields.currency === 'USD' ? 'dólares' : 'bolívares'}` },
    ...[
      { label: 'Existencias', path: fields.stock },
      { label: 'Disponible', path: fields.available },
      { label: 'Tasa del día', path: fields.rate },
      { label: otherPriceLabel(fields.currency), path: fields.otherPrice },
      { label: 'Tipo o detalle', path: fields.detail },
    ].flatMap(({ label, path }) => (path ? [{ label, value: `viene de ${path}` }] : [])),
  ];
}
