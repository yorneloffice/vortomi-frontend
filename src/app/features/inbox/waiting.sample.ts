import type { Conversation, Waiting } from '../../shared/api/models';

/** 'mock' mode: what the server would say waits for a person, from what the sample rows have. */
export function sampleWaiting({ status, handoffReason, unreadCount, lastMessageAt }: Conversation): Waiting | null {
  if (status !== 'open' || (!unreadCount && !handoffReason)) return null;
  const kind = handoffReason === 'payment_received' ? 'payment' : handoffReason ? 'handoff' : 'message';
  return { kind, since: lastMessageAt, answered: false };
}
