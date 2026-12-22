import type { CatalogTest } from './catalog-source.models';
import { completeFields, fieldMenus, previewRows, startingFields, toAddress } from './catalog-source.rules';

const TEST: CatalogTest = {
  count: 3,
  fields: [
    { path: 'nombre', kind: 'text', samples: [{ text: 'Café', amount: null }, { text: 'Pan', amount: null }, { text: null, amount: null }, { text: 'Té', amount: null }] },
    { path: 'precio', kind: 'number', samples: [{ text: '6,50', amount: 6.5 }, { text: '1', amount: 1 }, { text: '2', amount: 2 }, { text: '3', amount: 3 }] },
    { path: 'stock', kind: 'number', samples: [{ text: '18', amount: 18 }, { text: '0', amount: 0 }, { text: '1', amount: 1 }, { text: null, amount: null }] },
    { path: 'activo', kind: 'boolean', samples: [{ text: 'Sí', amount: null }, { text: 'Sí', amount: null }, { text: 'Sí', amount: null }, { text: 'No', amount: null }] },
  ],
  suggestion: { name: 'nombre', price: 'precio', currency: null, stock: 'stock', available: 'activo' },
};
const FIELDS = { name: 'nombre', price: 'precio', currency: 'USD' as const, stock: 'stock', available: null };

describe('the address', () => {
  it('goes without a key when the API is public, and leaves the stored one alone when it is kept', () => {
    expect(toAddress({ url: ' https://a.test/p ', keepKey: false, key: ' ' })).toEqual({ url: 'https://a.test/p', apiKey: null });
    expect(toAddress({ url: 'https://a.test/p', keepKey: false, key: 'abc' })).toEqual({ url: 'https://a.test/p', apiKey: 'abc' });
    expect(toAddress({ url: 'https://a.test/p', keepKey: true, key: '' })).toEqual({ url: 'https://a.test/p' });
  });

  it('says what to fix before asking the server', () => {
    for (const url of ['', 'http://a.test', 'a.test/p', 'https://a b']) expect(typeof toAddress({ url, keepKey: false, key: '' })).toBe('string');
    expect(typeof toAddress({ url: 'https://a.test', keepKey: false, key: 'dos partes' })).toBe('string');
  });
});

describe('the fields', () => {
  it('offers for each one only what can be it', () => {
    const menus = fieldMenus(TEST);
    expect(menus.price.map((o) => o.value)).toEqual(['precio', 'stock']);
    expect(menus.name.map((o) => o.value)).not.toContain('activo');
    expect(menus.available?.map((o) => o.value)).toEqual(['', 'activo']);
    expect(fieldMenus({ ...TEST, fields: TEST.fields.slice(0, 3) }).available).toBeNull();
  });

  it('starts from what was saved, unless the API no longer has it', () => {
    expect(startingFields(TEST, { ...FIELDS, stock: 'cantidad' })).toEqual({ ...FIELDS, stock: null });
    expect(startingFields(TEST, { ...FIELDS, price: 'monto' })).toEqual(TEST.suggestion);
  });

  it('is not complete until someone says the currency', () => {
    expect(completeFields(TEST.suggestion)).toBeNull();
    expect(completeFields({ ...TEST.suggestion, currency: 'VES' })?.currency).toBe('VES');
  });
});

describe('the preview', () => {
  it('shows the first products as the agent will offer them, without those it leaves out', () => {
    expect(previewRows(TEST, { ...FIELDS, available: 'activo' })).toEqual([
      { name: 'Café', price: '6,50 $', availability: 'Quedan 18', offered: true },
      { name: 'Pan', price: '1,00 $', availability: 'Agotado', offered: false },
      { name: 'Té', price: '3,00 $', availability: 'No disponible', offered: false },
    ]);
    expect(previewRows(TEST, { ...FIELDS, stock: null, currency: 'VES' })[0]).toMatchObject({ price: '6,50 Bs', availability: 'Disponible' });
  });
});
