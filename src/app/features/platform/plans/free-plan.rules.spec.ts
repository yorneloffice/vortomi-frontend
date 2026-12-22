import type { SubscriptionRow } from '../../../shared/api/subscriptions';
import { freePlanLine, matchesFilter, stateLabel } from '../subscriptions/billing.rules';
import { withPending } from './benefits-editor';
import { freePlanDraft, freePlanLength, readFreePlan } from './free-plan.rules';

const settings = { enabled: true, name: 'Gratis', days: 7, benefits: ['Todo el panel'] };

describe('the free plan form (mockup web-57)', () => {
  it('opens on the length it has, listed or not, and saves the same', () => {
    for (const [days, duration] of [[7, '7'], [30, '30'], [45, 'other'], [null, 'forever']] as const) {
      const draft = freePlanDraft({ ...settings, days });
      expect(draft.duration).toBe(duration);
      expect(readFreePlan(draft)).toEqual({ input: { ...settings, days } });
    }
  });

  it('asks for a name and whole days from 1 to 365', () => {
    const draft = freePlanDraft(settings);
    expect(readFreePlan({ ...draft, name: ' ' })).toEqual({ problem: 'Escribe el nombre del plan.' });
    for (const days of ['', '0', '366', '1,5']) expect(readFreePlan({ ...draft, duration: 'other', days })).toHaveProperty('problem');
  });

  it('keeps a benefit typed but not added', () => {
    expect(withPending([' Uno ', ''], ' Dos ')).toEqual(['Uno', 'Dos']);
    expect(withPending(['Uno'], '')).toEqual(['Uno']);
  });

  it('says its length on the card', () => {
    expect(freePlanLength(1)).toBe('1 día desde que conecta su primer número.');
    expect(freePlanLength(null)).toBe('Sin vencimiento.');
  });
});

describe('a company on the free plan, in Cobros', () => {
  const row = (freePlan: SubscriptionRow['freePlan']) => ({ state: 'none', nextDueOn: null, freePlan }) as SubscriptionRow;
  const free = row({ name: 'Gratis', days: 7, endsOn: null });

  it('is not «Sin plan»', () => {
    expect(stateLabel(free, '2026-12-22').text).toBe('Plan gratuito');
    expect(stateLabel(row(null), '2026-12-22').text).toBe('Sin plan');
    expect([matchesFilter(free, 'free'), matchesFilter(free, 'none'), matchesFilter(row(null), 'none')]).toEqual([true, false, true]);
  });

  it('says until when', () => {
    expect(freePlanLine({ days: 7, endsOn: null })).toBe('empieza con su primer número');
    expect(freePlanLine({ days: 7, endsOn: '2026-12-29' })).toBe('hasta el 29 dic 2026');
    expect(freePlanLine({ days: null, endsOn: null })).toBe('sin vencimiento');
  });
});
