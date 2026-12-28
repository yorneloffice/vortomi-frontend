import type { IsoDate } from '../../shared/api/models';

/** Who is configuring it: the company in its panel, or our team in the console. */
export type CatalogAudience = 'company' | 'console';
export type CatalogCurrency = 'USD' | 'VES';

/** Which fields of the company's API are what the agent needs. */
export interface CatalogFields {
  name: string;
  price: string;
  currency: CatalogCurrency;
  stock: string | null;
  available: string | null;
  /** What tells alike products apart: size, presentation, type... */
  detail: string | null;
  /** The price in the other currency; it goes with `rate`. */
  otherPrice: string | null;
  /** The system's own rate, outside its products. */
  rate: string | null;
}

export interface CatalogConnection {
  enabled: boolean;
  url: string;
  hasKey: boolean;
  fields: CatalogFields;
  updatedAt: IsoDate;
  updatedBy: { name: string | null; from: CatalogAudience };
}

/** GET /tenants/:id/catalog-source */
export interface CatalogConnectionView {
  connection: CatalogConnection | null;
}

export interface CatalogField {
  path: string;
  kind: 'text' | 'number' | 'boolean';
  /** This field in the first products, already read by the server. */
  samples: { text: string | null; amount: number | null }[];
}

/** POST /tenants/:id/catalog-source/test */
export interface CatalogTest {
  count: number;
  fields: CatalogField[];
  /** Amounts outside the products, with one sample each: where the rate would be. */
  general: CatalogField[];
  suggestion: { [K in keyof CatalogFields]: CatalogFields[K] | null };
}

/** apiKey left out: the stored one serves; null: the API is public. */
export interface CatalogAddress {
  url: string;
  apiKey?: string | null;
}
