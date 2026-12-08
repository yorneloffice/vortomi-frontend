import type { MessageTemplate } from '../../shared/api/models';
import { chargedAs, formatPrice, marketingTimesUtility, templateTitle, upcomingChange } from './template-cost.rules';

const base: MessageTemplate = {
  id: 'tpl-1',
  tenantId: 't-1',
  name: 'recordatorio_de_pago',
  displayName: 'Recordatorio de pago',
  category: 'utility',
  metaCategory: 'utility',
  pendingCategory: null,
  pendingCategoryAt: null,
  approvedAt: '2026-11-10T14:00:00.000Z',
  language: 'es',
  status: 'approved',
  rejectionReason: null,
  body: 'Hola {{1}}',
};
const now = new Date('2026-12-08T12:00:00Z');

describe('template cost rules', () => {
  it('prices read as approximate dollars', () => {
    expect(formatPrice('marketing')).toBe('≈ 0,074 $');
    expect(formatPrice('utility')).toBe('≈ 0,011 $');
    expect(marketingTimesUtility()).toBe(7);
  });

  it('the name people typed comes first; old templates keep Meta’s', () => {
    expect(templateTitle(base)).toBe('Recordatorio de pago');
    expect(templateTitle({ ...base, displayName: null })).toBe('recordatorio_de_pago');
  });

  it('an announced change is upcoming until its date, then it is what Meta charges', () => {
    const announced = { ...base, pendingCategory: 'marketing' as const, pendingCategoryAt: '2027-01-01T04:00:00.000Z' };
    expect(chargedAs(announced, now)).toBe('utility');
    expect(upcomingChange(announced, now)).toEqual({ category: 'marketing', at: new Date('2027-01-01T04:00:00.000Z') });
    const later = new Date('2027-01-02T00:00:00Z');
    expect(chargedAs(announced, later)).toBe('marketing');
    expect(upcomingChange(announced, later)).toBeNull();
  });

  it('a template still in review has no type yet', () => {
    expect(chargedAs({ ...base, status: 'pending', metaCategory: null }, now)).toBeNull();
  });
});
