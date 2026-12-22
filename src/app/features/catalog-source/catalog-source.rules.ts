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

const EXAMPLE = 26;

/** One menu entry per field, with what the first product has in it. */
function optionsOf(fields: CatalogField[]): MenuOption[] {
  return fields.map((f) => {
    const example = f.samples.find((s) => s.text)?.text ?? '';
    return { value: f.path, label: f.path, hint: example.length > EXAMPLE ? `${example.slice(0, EXAMPLE)}…` : example };
  });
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
    stock: [{ value: NONE, label: 'Mi API no trae este dato' }, ...optionsOf(numbers)],
    available: flags.length ? [{ value: NONE, label: 'Mi API no trae este dato' }, ...optionsOf(flags)] : null,
  };
}

/** What the form starts with after a test: what was saved, where the API still has it; else what was recognized. */
export function startingFields(test: CatalogTest, saved: CatalogFields | null): FieldsDraft {
  const known = new Set(test.fields.map((f) => f.path));
  if (!saved || !known.has(saved.name) || !known.has(saved.price)) return { ...test.suggestion };
  const still = (path: string | null) => (path !== null && known.has(path) ? path : null);
  return { ...saved, stock: still(saved.stock), available: still(saved.available) };
}

/** The fields ready to save, or null while something is missing. */
export function completeFields(draft: FieldsDraft): CatalogFields | null {
  const { name, price, currency } = draft;
  return name && price && currency ? { ...draft, name, price, currency } : null;
}

export interface PreviewRow {
  name: string;
  price: string;
  availability: string;
  /** Whether the agent would offer it. */
  offered: boolean;
}

/** «Así lo verá tu agente»: the first products with the chosen fields; those without a name or price are left out, as the agent does. */
export function previewRows(test: CatalogTest, fields: CatalogFields): PreviewRow[] {
  const samples = (path: string | null) => test.fields.find((f) => f.path === path)?.samples ?? [];
  const [names, prices, stocks, flags] = [samples(fields.name), samples(fields.price), samples(fields.stock), samples(fields.available)];
  return names.flatMap(({ text: name }, i) => {
    const price = prices[i]?.amount ?? null;
    if (!name || price === null || price <= 0) return [];
    const stock = stocks[i]?.amount ?? null;
    const hidden = flags[i]?.text === 'No';
    const offered = !hidden && (stock === null || stock > 0);
    const availability = hidden ? 'No disponible' : stock === null ? 'Disponible' : stock > 0 ? `Quedan ${new Intl.NumberFormat('es-VE').format(stock)}` : 'Agotado';
    return [{ name, price: formatAmount(price, fields.currency), availability, offered }];
  });
}

/** The saved connection in read mode: label and value pairs. */
export function savedFacts(connection: CatalogConnection): { label: string; value: string }[] {
  const { fields } = connection;
  return [
    { label: 'Dirección', value: connection.url },
    { label: 'Clave de acceso', value: connection.hasKey ? 'Guardada y cifrada' : 'Sin clave (API pública)' },
    ...(fields
      ? [
          { label: 'El nombre viene de', value: fields.name },
          { label: 'El precio viene de', value: `${fields.price}, en ${fields.currency === 'USD' ? 'dólares' : 'bolívares'}` },
          { label: 'Las existencias vienen de', value: fields.stock ?? 'La API no trae este dato' },
          ...(fields.available ? [{ label: 'Si se vende, lo dice', value: fields.available }] : []),
        ]
      : []),
  ];
}
