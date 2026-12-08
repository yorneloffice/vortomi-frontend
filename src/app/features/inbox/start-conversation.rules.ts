// Writing first to a customer (mockup web-53). The server has the final word on every rule;
// these only keep the window honest before sending.
import type { ChannelAccount, Membership, MessageTemplate } from '../../shared/api/models';
import { templateVariables } from '../templates/templates.rules';

// Venezuela: the country of the first companies, written in front of local numbers.
const DEFAULT_COUNTRY = '58';

/**
 * A typed phone as WhatsApp ids it (digits, country code first), or null when it cannot be one.
 * "0412 5550101" is a Venezuelan number written locally. Same rule as the server.
 */
export function normalizePhone(typed: string): string | null {
  let digits = typed.replace(/\D/g, '');
  if (/^0\d{10}$/.test(digits) && !typed.trim().startsWith('+')) digits = DEFAULT_COUNTRY + digits.slice(1);
  return /^[1-9]\d{7,14}$/.test(digits) ? digits : null;
}

/** Numbers a person may write from: admins any live one, agents the ones given to them. */
export function startableChannels(channels: ChannelAccount[], membership: Membership | null): ChannelAccount[] {
  const live = channels.filter((c) => c.statusReason !== 'removed');
  if (!membership) return [];
  return membership.role === 'admin' ? live : live.filter((c) => membership.channelAccountIds.includes(c.id));
}

/** Only templates Meta approved, of that number's account, open a conversation. */
export function usableTemplates(templates: MessageTemplate[], channel: ChannelAccount | null): MessageTemplate[] {
  if (!channel) return [];
  return templates.filter((t) => t.status === 'approved' && (!t.wabaId || t.wabaId === channel.wabaId));
}

/** The template's data, in order: one value per {{1}}, {{2}}... */
export const parameterSlots = (template: MessageTemplate | null): number[] =>
  template ? [...templateVariables(template.body)].sort((a, b) => a - b) : [];

/** What the customer will read, with the data typed so far. */
export function fillTemplate(body: string, values: string[]): string {
  return body.replace(/\{\{(\d+)\}\}/g, (match, n: string) => values[Number(n) - 1]?.trim() || match);
}
