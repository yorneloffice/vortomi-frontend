import type { Id, Order, Waiting } from '../../shared/api/models';
import { formatUsdCents } from '../../shared/format/money';
import { HANDOFF_LABEL } from '../agent/agent.models';
import type { InboxItem } from '../inbox/inbox.filters';
import { lineText, orderTotalCents } from '../orders/orders.models';
import type { AlertSettings } from './alert-preferences';

/** Something to ring about: the conversation it is of, and whether it is the first notice or a reminder. */
export interface Alert {
  /** The same thing never rings twice. */
  key: string;
  kind: Waiting['kind'] | 'reminder' | 'any_message';
  item: InboxItem;
}

/** What was already on screen, so only what is new rings. */
export interface AlertMemory {
  /** Null until the first look: what was already waiting when Vortomi opened does not ring. */
  known: ReadonlySet<string> | null;
  /** Unread messages of each conversation at the last look. */
  unread: ReadonlyMap<Id, number>;
}

export const NO_MEMORY: AlertMemory = { known: null, unread: new Map() };

const keyOf = (item: InboxItem, waiting: Waiting) => `${waiting.kind}:${item.conversation.id}:${waiting.since}`;

/**
 * What rings now, and what to remember for the next look. `items` are the conversations the person
 * sees, so whoever attends a chat gets its notices and so do the admins; nobody else.
 */
export function look(items: readonly InboxItem[], memory: AlertMemory, settings: AlertSettings, now: number): { alerts: Alert[]; memory: AlertMemory } {
  const known = new Set(memory.known ?? []);
  const current = new Set<string>();
  const alerts: Alert[] = [];
  const once = (alert: Alert) => {
    current.add(alert.key);
    if (!known.has(alert.key) && memory.known) alerts.push(alert);
  };
  for (const item of items) {
    const { waiting, id, unreadCount } = item.conversation;
    const wanted = !!waiting && (settings.moment !== 'payment' || waiting.kind === 'payment');
    if (waiting && wanted) {
      const key = keyOf(item, waiting);
      once({ key, kind: waiting.kind, item });
      const late = settings.remindAfter > 0 && !waiting.answered && now - Date.parse(waiting.since) >= settings.remindAfter * 60_000;
      // Seen for the first time already late (the computer was asleep): one notice is enough.
      if (late && known.has(key)) once({ key: `reminder:${key}`, kind: 'reminder', item });
      else if (late) current.add(`reminder:${key}`);
    } else if (settings.moment === 'any_message' && memory.known && unreadCount > (memory.unread.get(id) ?? 0)) {
      alerts.push({ key: `any:${id}:${item.conversation.lastMessageAt}`, kind: 'any_message', item });
    }
  }
  return { alerts, memory: { known: current, unread: new Map(items.map((i) => [i.conversation.id, i.conversation.unreadCount])) } };
}

const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

/** What the notice says. `order`: the one the payment opened, once it is known. */
export function alertText({ kind, item }: Alert, now: number, order: Order | null = null): { title: string; body: string } {
  const { contact, conversation } = item;
  const { waiting, handoffReason, lastMessagePreview } = conversation;
  switch (kind) {
    case 'payment':
      return { title: `${contact.name} mandó un pago`, body: order?.lines.length ? `${purchaseText(order)} · ${formatUsdCents(orderTotalCents(order))}. Toca para revisarlo.` : 'Toca para revisarlo.' };
    case 'handoff':
      return handoffReason === 'customer_asked'
        ? { title: `${contact.name} pidió una persona`, body: lastMessagePreview || 'Toca para responderle.' }
        : { title: `${contact.name} necesita a tu equipo`, body: `${handoffReason ? HANDOFF_LABEL[handoffReason] : 'El agente te pasó el chat'}. Toca para responderle.` };
    case 'reminder': {
      const minutes = waiting ? Math.max(1, Math.floor((now - Date.parse(waiting.since)) / 60_000)) : 0;
      const what = waiting?.kind === 'payment' ? 'Mandó un pago' : handoffReason === 'customer_asked' ? 'Pidió una persona' : 'Escribió';
      return { title: `${firstName(contact.name)} sigue esperando`, body: `${what} hace ${minutes} ${minutes === 1 ? 'minuto' : 'minutos'} y nadie le ha respondido.` };
    }
    default:
      return { title: contact.name, body: lastMessagePreview || 'Te escribió por WhatsApp.' };
  }
}

/** "1 × Pan de jamón", or "1 × Pan de jamón y 2 productos más". */
function purchaseText({ lines }: Order): string {
  const more = lines.length - 1;
  return `${lineText(lines[0]!)}${more ? ` y ${more} ${more === 1 ? 'producto' : 'productos'} más` : ''}`;
}

/** What was bought is read from the chat a moment after the payment arrives: the notice waits this long for it. */
const LINES_WAIT_MS = 20_000;

/** The order to name in the notice, and whether it is still worth waiting to know what was bought. */
export function orderToName(orders: readonly Order[], now: number): { order: Order | null; wait: boolean } {
  const [order] = [...orders].filter((o) => o.status === 'payment_review').sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (!order) return { order: null, wait: false };
  return { order, wait: !order.lines.length && now - Date.parse(order.createdAt) < LINES_WAIT_MS };
}
