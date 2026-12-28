import type { CatalogTest } from './catalog-source.models';
import { completeFields, extraMenus, extrasInUse, fieldMenus, previewRows, savedFacts, startingFields, toAddress, withChange } from './catalog-source.rules';

const TEST: CatalogTest = {
  count: 3,
  fields: [
    { path: 'nombre', kind: 'text', samples: [{ text: 'Café', amount: null }, { text: 'Pan', amount: null }, { text: null, amount: null }, { text: 'Té', amount: null }] },
    { path: 'precio', kind: 'number', samples: [{ text: '6,50', amount: 6.5 }, { text: '1', amount: 1 }, { text: '2', amount: 2 }, { text: '3', amount: 3 }] },
    { path: 'stock', kind: 'number', samples: [{ text: '18', amount: 18 }, { text: '0', amount: 0 }, { text: '1', amount: 1 }, { text: null, amount: null }] },
    { path: 'activo', kind: 'boolean', samples: [{ text: 'Sí', amount: null }, { text: 'Sí', amount: null }, { text: 'Sí', amount: null }, { text: 'No', amount: null }] },
  ],
  general: [],
  suggestion: { name: 'nombre', price: 'precio', currency: null, stock: 'stock', available: 'activo', detail: null, otherPrice: null, rate: null },
};
const FIELDS = { name: 'nombre', price: 'precio', currency: 'USD' as const, stock: 'stock', available: null, detail: null, otherPrice: null, rate: null };

const RICH: CatalogTest = {
  ...TEST,
  fields: [
    ...TEST.fields,
    { path: 'talla', kind: 'text', samples: [{ text: 'Talla M', amount: null }] },
    { path: 'precio_bs', kind: 'number', samples: [{ text: '1630', amount: 1630 }] },
  ],
  general: [{ path: 'tasa', kind: 'number', samples: [{ text: '250', amount: 250 }] }],
};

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
      { name: 'Café', price: '6,50 $', otherPrice: null, about: 'Quedan 18', offered: true },
      { name: 'Pan', price: '1,00 $', otherPrice: null, about: 'Agotado', offered: false },
      { name: 'Té', price: '3,00 $', otherPrice: null, about: 'No disponible', offered: false },
    ]);
    expect(previewRows(TEST, { ...FIELDS, stock: null, currency: 'VES' })[0]).toMatchObject({ price: '6,50 Bs', about: 'Disponible' });
  });

  it('with the system’s rate shows both prices: the given one, else the calculated', () => {
    const rows = (change: object) => previewRows(RICH, { ...FIELDS, rate: 'tasa', detail: 'talla', ...change });
    expect(rows({ otherPrice: 'precio_bs' })[0]).toMatchObject({ price: '6,50 $', otherPrice: '1.630,00 Bs', about: 'Talla M · Quedan 18' });
    expect(rows({})[0]).toMatchObject({ otherPrice: '1.625,00 Bs' });
    expect(rows({ price: 'precio_bs', currency: 'VES' })[0]).toMatchObject({ price: '1.630,00 Bs', otherPrice: '6,52 $' });
  });
});

describe('«Más datos»', () => {
  it('is not shown when the API gives nothing for it', () => {
    expect(extraMenus(TEST, FIELDS)).toBeNull();
  });

  it('offers the other price only with a rate, and never the same field twice', () => {
    expect(extraMenus(RICH, FIELDS)).toMatchObject({ otherPrice: null, rate: [{ value: '' }, { value: 'tasa', label: '250', note: 'viene de tasa' }], detail: [{ value: '' }, { value: 'talla' }] });
    expect(extraMenus(RICH, { ...FIELDS, rate: 'tasa' })!.otherPrice!.map((o) => o.value)).toEqual(['', 'stock', 'precio_bs']);
  });

  it('forgets the other price when its price, currency or rate change', () => {
    const chosen = { ...FIELDS, rate: 'tasa', otherPrice: 'precio_bs' };
    expect(withChange(chosen, { detail: 'talla' }).otherPrice).toBe('precio_bs');
    for (const change of [{ price: 'stock' }, { currency: 'VES' as const }, { rate: null }]) expect(withChange(chosen, change).otherPrice).toBeNull();
  });

  it('says what is in use, closed and once saved', () => {
    const fields = { ...FIELDS, rate: 'tasa', otherPrice: 'precio_bs', detail: 'talla' };
    expect(extrasInUse(fields)).toBe('En uso: tasa del día, precio en bolívares y tipo o detalle.');
    expect(extrasInUse(FIELDS)).toContain('Opcionales');
    const facts = savedFacts({ enabled: true, url: 'https://a.test', hasKey: false, fields, updatedAt: '', updatedBy: { name: null, from: 'company' } });
    expect(facts).toContainEqual({ label: 'Tasa del día', value: 'viene de tasa' });
    expect(facts.map((f) => f.label)).not.toContain('Disponible');
  });
});
