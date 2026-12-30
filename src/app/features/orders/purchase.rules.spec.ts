import type { Order, Product, ProductVariant } from '../../shared/api/models';
import { isPaymentToReview, needsLines, orderActions } from './orders.models';
import { draftOf, emptyDraft, lineOf, linesOf, optionsFrom, withName, withOption } from './purchase.rules';

const cheese = { variantId: 'v1', name: 'Queso', priceCents: 999, saleUnit: 'kg' as const };

describe('«Qué compró»', () => {
  it('saves a product typed by hand once it has name, quantity and price', () => {
    const draft = { ...emptyDraft(), name: ' Pan de jamón ' };
    expect(lineOf(draft)).toBeNull();
    expect(lineOf({ ...draft, price: '14,00' })).toEqual({ variantId: null, name: 'Pan de jamón', quantity: 1, saleUnit: 'unit', unitPriceCents: 1400 });
    expect(lineOf({ ...draft, price: '14', quantity: '0' })).toBeNull();
    expect(linesOf([{ ...draft, price: '14' }, emptyDraft()])).toBeNull();
  });

  it('takes unit and price from the inventory, and lets go of it when another name is typed', () => {
    const chosen = withOption(emptyDraft(), cheese);
    expect(lineOf({ ...chosen, quantity: '1,5' })).toEqual({ variantId: 'v1', name: 'Queso', quantity: 1.5, saleUnit: 'kg', unitPriceCents: 999 });
    expect(withName(chosen, 'Queso crema')).toMatchObject({ variantId: null, saleUnit: 'unit', price: '9,99' });
  });

  it('reads back what the order has', () => {
    const line = { variantId: 'v1', name: 'Queso', quantity: 1.5, saleUnit: 'kg' as const, unitPriceCents: 123456 };
    expect(lineOf(draftOf(line))).toEqual(line);
  });

  it('offers active products, naming the version only when there are several', () => {
    const product = (name: string, active = true) => ({ name, active, saleUnit: 'unit' }) as Product;
    const variant = (id: string, name: string) => ({ id, name, priceCents: 100 }) as ProductVariant;
    const options = optionsFrom([
      { product: product('Torta'), variants: [variant('1', 'Único')] },
      { product: product('Franela'), variants: [variant('2', 'M'), variant('3', 'L')] },
      { product: product('Vieja', false), variants: [variant('4', 'Único')] },
    ]);
    expect(options.map((o) => o.name)).toEqual(['Torta', 'Franela · M', 'Franela · L']);
  });
});

describe('an order opened by a payment', () => {
  const order = (overrides: Partial<Order> = {}) => ({ origin: 'payment', status: 'payment_review', lines: [], ...overrides }) as unknown as Order;

  it('is reviewed as a payment until it is confirmed, then as any other order', () => {
    expect(orderActions(order()).map((a) => a.label)).toEqual(['Confirmar pago', 'No es un pago']);
    expect(needsLines(order())).toBe(true);
    expect(isPaymentToReview(order({ status: 'confirmed' }))).toBe(false);
    expect(orderActions(order({ status: 'confirmed' })).map((a) => a.action)).toEqual(['done', 'cancelled']);
    expect(orderActions(order({ origin: 'agent' })).map((a) => a.label)).toEqual(['Confirmar pedido', 'Cancelar']);
    expect(needsLines(order({ origin: 'agent' }))).toBe(false);
  });
});
