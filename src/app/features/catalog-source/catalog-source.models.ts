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
}

export interface CatalogConnection {
  /** 'own': set up in this screen; 'vortomi': our team wrote it for that company's system. */
  kind: 'own' | 'vortomi';
  enabled: boolean;
  url: string;
  hasKey: boolean;
  fields: CatalogFields | null;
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
  suggestion: { [K in keyof CatalogFields]: CatalogFields[K] | null };
}

/** apiKey left out: the stored one serves; null: the API is public. */
export interface CatalogAddress {
  url: string;
  apiKey?: string | null;
}
