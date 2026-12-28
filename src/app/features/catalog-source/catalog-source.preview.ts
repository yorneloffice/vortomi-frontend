import { Injectable } from '@angular/core';
import type { Id } from '../../shared/api/models';
import type { CatalogSourceApi } from './catalog-source-remote';
import type { CatalogAddress, CatalogConnection, CatalogField, CatalogFields, CatalogTest } from './catalog-source.models';

const texts = (path: string, values: string[]): CatalogField => ({ path, kind: 'text', samples: values.map((text) => ({ text, amount: null })) });
const numbers = (path: string, values: number[]): CatalogField => ({ path, kind: 'number', samples: values.map((amount) => ({ text: String(amount), amount })) });

const SAMPLE: CatalogTest = {
  count: 24,
  fields: [
    numbers('id', [1, 2, 3]),
    texts('nombre', ['Café molido 500 g', 'Azúcar 1 kg', 'Harina de maíz 1 kg']),
    numbers('precio_costo', [4.1, 1.2, 0.9]),
    numbers('precio_venta', [6.5, 1.8, 1.35]),
    numbers('stock', [18, 40, 0]),
    { path: 'activo', kind: 'boolean', samples: [{ text: 'Sí', amount: null }, { text: 'Sí', amount: null }, { text: 'Sí', amount: null }] },
    texts('categoria.nombre', ['Víveres', 'Víveres', 'Víveres']),
    texts('presentacion', ['Bolsa', 'Paquete', 'Caja de 12']),
    numbers('precio_venta_bs', [1625, 450, 337.5]),
  ],
  general: [numbers('total', [24]), numbers('tasa.valor', [250])],
  suggestion: { name: 'nombre', price: 'precio_venta', currency: null, stock: 'stock', available: 'activo', detail: 'presentacion', otherPrice: null, rate: 'tasa.valor' },
};

/** The panel without a server ('mock' mode, never deployed): connections live in memory. */
@Injectable({ providedIn: 'root' })
export class CatalogSourcePreview implements CatalogSourceApi {
  private readonly connections = new Map<Id, CatalogConnection>();

  async get(tenantId: Id) {
    return { connection: this.connections.get(tenantId) ?? null };
  }

  async test(): Promise<CatalogTest> {
    return SAMPLE;
  }

  async check() {
    return { products: SAMPLE.count };
  }

  async save(tenantId: Id, input: CatalogAddress & { fields: CatalogFields }) {
    const before = this.connections.get(tenantId);
    this.connections.set(tenantId, {
      enabled: before?.enabled ?? false,
      url: input.url,
      hasKey: input.apiKey === undefined ? (before?.hasKey ?? false) : input.apiKey !== null,
      fields: input.fields,
      updatedAt: new Date().toISOString(),
      updatedBy: { name: 'Laura Méndez', from: 'company' },
    });
    return { ...(await this.get(tenantId)), saved: { products: SAMPLE.count, skipped: 0 } };
  }

  async setEnabled(tenantId: Id, enabled: boolean) {
    const connection = this.connections.get(tenantId);
    if (connection) this.connections.set(tenantId, { ...connection, enabled });
    return this.get(tenantId);
  }

  async remove(tenantId: Id) {
    this.connections.delete(tenantId);
    return this.get(tenantId);
  }
}
