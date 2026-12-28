import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ApiFailure } from '../../core/api/api-error';
import { Session } from '../../core/session';
import { Confirm } from '../../shared/ui/confirm';
import { UnsavedChanges } from '../../shared/ui/unsaved-changes';
import { CatalogSourceSettings } from './catalog-source-settings';
import type { CatalogConnection, CatalogTest } from './catalog-source.models';
import { CatalogSourceRemote } from './catalog-source-remote';

const CONNECTION: CatalogConnection = {
  enabled: false, url: 'https://a.test/p', hasKey: true, updatedAt: '2026-12-22T14:00:00Z', updatedBy: { name: 'Laura', from: 'company' },
  fields: { name: 'nombre', price: 'precio', currency: 'USD', stock: null, available: null, detail: null, otherPrice: null, rate: null },
};
const TEST: CatalogTest = {
  count: 1,
  fields: [
    { path: 'nombre', kind: 'text', samples: [{ text: 'Café', amount: null }] },
    { path: 'precio', kind: 'number', samples: [{ text: '6.5', amount: 6.5 }] },
  ],
  general: [],
  suggestion: { name: 'nombre', price: 'precio', currency: 'USD', stock: null, available: null, detail: null, otherPrice: null, rate: null },
};

async function setup(connection: CatalogConnection | null) {
  const api = {
    get: vi.fn(() => Promise.resolve({ connection })),
    test: vi.fn(() => Promise.resolve(TEST)),
    save: vi.fn(() => Promise.resolve({ connection: { ...CONNECTION, hasKey: false }, saved: { products: 1, skipped: 0 } })),
    setEnabled: vi.fn((_id: string, enabled: boolean) => Promise.resolve({ connection: { ...CONNECTION, enabled } })),
  };
  const ask = vi.fn(async (request: { action?: () => Promise<unknown> }) => { await request.action?.(); return true; });
  TestBed.configureTestingModule({
    providers: [
      { provide: CatalogSourceRemote, useValue: { for: () => api } },
      { provide: Session, useValue: { timezone: signal('America/Caracas') } },
      { provide: Confirm, useValue: { ask } },
    ],
  });
  const fixture = TestBed.createComponent(CatalogSourceSettings);
  fixture.componentRef.setInput('tenantId', 'ten_1');
  await fixture.whenStable();
  const host = fixture.nativeElement as HTMLElement;
  const button = (text: string) => [...host.querySelectorAll('button')].find((b) => b.textContent?.trim() === text);
  const press = async (text: string) => { button(text)!.click(); await fixture.whenStable(); };
  const type = async (selector: string, text: string) => {
    const input = host.querySelector<HTMLInputElement>(selector)!;
    input.value = text;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  };
  return { api, ask, host, button, press, type, unsaved: TestBed.inject(UnsavedChanges) };
}

describe('CatalogSourceSettings', () => {
  it('connects a public API: address, test, confirm, save, and only then offers to use it', async () => {
    const { api, ask, host, button, press, type } = await setup(null);
    expect(host.querySelector<HTMLButtonElement>('[role=switch]')!.disabled).toBe(true);
    expect(button('Guardar')).toBeUndefined();
    await type('#catalog-url', 'https://a.test/p');
    await press('Probar conexión');
    expect(api.test).toHaveBeenCalledWith('ten_1', { url: 'https://a.test/p', apiKey: null });
    expect(host.textContent).toContain('Encontramos 1 producto.');
    expect(host.textContent).toContain('6,50 $');
    await press('Guardar');
    expect(api.save).toHaveBeenCalledWith('ten_1', { url: 'https://a.test/p', apiKey: null, fields: TEST.suggestion });
    expect(ask).toHaveBeenCalledOnce();
    expect(host.querySelector('[role=switch]')!.getAttribute('aria-checked')).toBe('true');
  });

  it('another address after the test asks to test again', async () => {
    const { button, press, type, unsaved } = await setup(null);
    expect(unsaved.any()).toBe(false);
    await type('#catalog-url', 'https://a.test/p');
    await press('Probar conexión');
    expect(button('Guardar')).toBeDefined();
    await type('#catalog-url', 'https://a.test/otra');
    expect(button('Guardar')).toBeUndefined();
    expect(unsaved.any()).toBe(true);
  });

  it('a saved connection shows as text, never its key, and editing keeps the key unless changed', async () => {
    const { api, host, press } = await setup(CONNECTION);
    expect(host.querySelector('input')).toBeNull();
    expect(host.textContent).toContain('Guardada y cifrada');
    await press('Editar');
    await press('Probar conexión');
    expect(api.test).toHaveBeenCalledWith('ten_1', { url: 'https://a.test/p' });
  });

  it('«Más datos» shows only when the API has more, and stays closed until asked for', async () => {
    const { api, host, press, type } = await setup(null);
    await type('#catalog-url', 'https://a.test/p');
    await press('Probar conexión');
    expect(host.textContent).not.toContain('Más datos');
    api.test.mockResolvedValueOnce({ ...TEST, general: [{ path: 'tasa', kind: 'number', samples: [{ text: '250', amount: 250 }] }], suggestion: { ...TEST.suggestion, rate: 'tasa' } });
    await press('Probar conexión');
    expect(host.textContent).toContain('En uso: tasa del día.');
    expect(host.textContent).toContain('250,00 Bs por dólar');
    const top = host.querySelector<HTMLButtonElement>('app-catalog-extra-fields .top')!;
    expect(top.getAttribute('aria-expanded')).toBe('false');
    top.click();
    await Promise.resolve();
    await press('Guardar');
    expect(api.save).toHaveBeenCalledWith('ten_1', expect.objectContaining({ fields: { ...TEST.suggestion, rate: 'tasa' } }));
  });

  it('says why it could not be read and saves nothing', async () => {
    const { api, host, button, press, type } = await setup(null);
    await press('Probar conexión');
    expect(api.test).not.toHaveBeenCalled();
    api.test.mockRejectedValueOnce(new ApiFailure(422, 'catalog_denied', 'El sistema no dio permiso.'));
    await type('#catalog-url', 'https://a.test/p');
    await press('Probar conexión');
    expect(host.querySelector('[role=alert]')?.textContent).toContain('El sistema no dio permiso.');
    expect(button('Guardar')).toBeUndefined();
  });
});
