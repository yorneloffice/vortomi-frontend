import type { Conversation, Order, Waiting } from '../../shared/api/models';
import type { InboxItem } from '../inbox/inbox.filters';
import { DEFAULT_ALERTS, parseAlerts } from './alert-preferences';
import { NO_MEMORY, alertText, look, orderToName } from './alerts.rules';

const NOW = Date.parse('2026-12-30T10:20:00-04:00');
const waiting = (kind: Waiting['kind'], minutesAgo = 0, answered = false): Waiting => ({ kind, answered, since: new Date(NOW - minutesAgo * 60_000).toISOString() });
const item = (id: string, overrides: Partial<Conversation> = {}) =>
  ({ conversation: { id, unreadCount: 0, lastMessageAt: '2026-12-30T10:20:00-04:00', lastMessagePreview: 'Hola', ...overrides }, contact: { name: 'Carla Medina' } }) as InboxItem;
const kinds = (r: ReturnType<typeof look>) => r.alerts.map((a) => a.kind);
const order = (overrides: Partial<Order> = {}) =>
  ({ status: 'payment_review', createdAt: new Date(NOW).toISOString(), subtotalCents: 1400, deliveryCents: 0, lines: [{ name: 'Pan de jamón', quantity: 1, saleUnit: 'unit', unitPriceCents: 1400 }], ...overrides }) as Order;

describe('what rings', () => {
  it('nothing of what was already waiting when Vortomi opened, and each new thing once', () => {
    const first = look([item('a', { waiting: waiting('payment', 60) })], NO_MEMORY, DEFAULT_ALERTS, NOW);
    expect(first.alerts).toEqual([]);
    const items = [item('a', { waiting: waiting('payment', 60) }), item('b', { waiting: waiting('handoff') })];
    const second = look(items, first.memory, DEFAULT_ALERTS, NOW);
    expect(second.alerts.map((a) => a.item.conversation.id)).toEqual(['b']);
    expect(look(items, second.memory, DEFAULT_ALERTS, NOW).alerts).toEqual([]);
  });

  it('reminds once when nobody answers in time, and never when someone did', () => {
    const start = look([item('a', { waiting: waiting('payment') })], NO_MEMORY, DEFAULT_ALERTS, NOW);
    const at = (minutes: number, answered = false) => look([item('a', { waiting: waiting('payment', 0, answered) })], start.memory, DEFAULT_ALERTS, NOW + minutes * 60_000);
    expect(kinds(at(9))).toEqual([]);
    const late = at(10);
    expect(kinds(late)).toEqual(['reminder']);
    expect(kinds(look([item('a', { waiting: waiting('payment') })], late.memory, DEFAULT_ALERTS, NOW + 11 * 60_000))).toEqual([]);
    expect(kinds(at(10, true))).toEqual([]);
    expect(kinds(look([item('a', { waiting: waiting('payment') })], start.memory, { ...DEFAULT_ALERTS, remindAfter: 0 }, NOW + 60 * 60_000))).toEqual([]);
  });

  it('one notice, not two, for what is already late the first time it is seen', () => {
    const start = look([], NO_MEMORY, DEFAULT_ALERTS, NOW);
    const late = look([item('a', { waiting: waiting('payment', 30) })], start.memory, DEFAULT_ALERTS, NOW);
    expect(kinds(late)).toEqual(['payment']);
    expect(kinds(look([item('a', { waiting: waiting('payment', 30) })], late.memory, DEFAULT_ALERTS, NOW))).toEqual([]);
  });

  it('only what the person chose', () => {
    const start = look([], NO_MEMORY, DEFAULT_ALERTS, NOW);
    const items = [item('pay', { waiting: waiting('payment') }), item('ask', { waiting: waiting('handoff') }), item('talk', { unreadCount: 1 })];
    expect(kinds(look(items, start.memory, DEFAULT_ALERTS, NOW))).toEqual(['payment', 'handoff']);
    expect(kinds(look(items, start.memory, { ...DEFAULT_ALERTS, moment: 'payment' }, NOW))).toEqual(['payment']);
    const every = look(items, start.memory, { ...DEFAULT_ALERTS, moment: 'any_message' }, NOW);
    expect(kinds(every)).toEqual(['payment', 'handoff', 'any_message']);
    // Read, or answered by the agent: only one more unread message rings again.
    expect(kinds(look([item('talk', { unreadCount: 1, lastMessageAt: '2026-12-30T10:21:00-04:00' })], every.memory, { ...DEFAULT_ALERTS, moment: 'any_message' }, NOW))).toEqual([]);
  });
});

describe('what it says', () => {
  it('the payment with what was bought, when it is known', () => {
    const alert = { key: 'k', kind: 'payment' as const, item: item('a', { waiting: waiting('payment') }) };
    expect(alertText(alert, NOW, order()).title).toBe('Carla Medina mandó un pago');
    expect(alertText(alert, NOW, order()).body).toMatch(/^1 × Pan de jamón · .*14,00.*\. Toca para revisarlo\.$/);
    expect(alertText(alert, NOW).body).toBe('Toca para revisarlo.');
  });

  it('how long a customer has been waiting', () => {
    const alert = { key: 'k', kind: 'reminder' as const, item: item('a', { waiting: waiting('payment', 10) }) };
    expect(alertText(alert, NOW)).toEqual({ title: 'Carla sigue esperando', body: 'Mandó un pago hace 10 minutos y nadie le ha respondido.' });
  });

  it('waits a moment to know what was bought, not forever', () => {
    expect(orderToName([order({ lines: [] })], NOW + 5_000).wait).toBe(true);
    expect(orderToName([order({ lines: [] })], NOW + 21_000)).toMatchObject({ wait: false });
    expect(orderToName([order()], NOW).wait).toBe(false);
    expect(orderToName([order({ status: 'cancelled' })], NOW)).toEqual({ order: null, wait: false });
  });
});

it('keeps what was chosen on this device, and the default for anything odd', () => {
  expect(parseAlerts(null)).toEqual(DEFAULT_ALERTS);
  expect(parseAlerts('{"on":false,"moment":"payment","remindAfter":30}')).toEqual({ on: false, moment: 'payment', remindAfter: 30 });
  expect(parseAlerts('{"moment":"x","remindAfter":7}')).toEqual(DEFAULT_ALERTS);
  expect(parseAlerts('not json')).toEqual(DEFAULT_ALERTS);
});
