import { Injectable, inject } from '@angular/core';
import { ApiClient } from '../../core/api/api-client';
import { API_CONFIG } from '../../core/api/api-config';
import type { Id } from '../../shared/api/models';
import type { CatalogAddress, CatalogAudience, CatalogConnectionView, CatalogFields, CatalogTest } from './catalog-source.models';
import { CatalogSourcePreview } from './catalog-source.preview';

/** «Ajustes → Inventario»: a company's own API as the agent's catalog. */
export interface CatalogSourceApi {
  get(tenantId: Id): Promise<CatalogConnectionView>;
  test(tenantId: Id, address: CatalogAddress): Promise<CatalogTest>;
  /** Reads the saved connection again. */
  check(tenantId: Id): Promise<{ products: number }>;
  save(tenantId: Id, input: CatalogAddress & { fields: CatalogFields }): Promise<CatalogConnectionView & { saved: { products: number; skipped: number } }>;
  setEnabled(tenantId: Id, enabled: boolean): Promise<CatalogConnectionView>;
  remove(tenantId: Id): Promise<CatalogConnectionView>;
}

/** The same routes on both sides: the company's own, or the console's for that company. */
@Injectable({ providedIn: 'root' })
export class CatalogSourceRemote {
  private readonly api = inject(ApiClient);
  private readonly preview = inject(API_CONFIG).mode === 'mock' ? inject(CatalogSourcePreview) : null;

  for(audience: CatalogAudience): CatalogSourceApi {
    if (this.preview) return this.preview;
    const path = (tenantId: Id, rest = '') => `${audience === 'console' ? 'platform/' : ''}${this.api.company(tenantId, `catalog-source${rest}`)}`;
    return {
      get: (tenantId) => this.api.get(path(tenantId)),
      test: (tenantId, address) => this.api.post(path(tenantId, '/test'), address),
      check: (tenantId) => this.api.post(path(tenantId, '/check')),
      save: (tenantId, input) => this.api.put(path(tenantId), input),
      setEnabled: (tenantId, enabled) => this.api.put(path(tenantId, '/enabled'), { enabled }),
      remove: (tenantId) => this.api.delete(path(tenantId)),
    };
  }

  /** For everyone in the company: whether the agent sells from its API. */
  async usesApi(tenantId: Id): Promise<boolean> {
    if (this.preview) return (await this.preview.get(tenantId)).connection?.enabled ?? false;
    return (await this.api.get<{ usesApi: boolean }>(this.api.company(tenantId, 'catalog-source/status'))).usesApi;
  }
}
