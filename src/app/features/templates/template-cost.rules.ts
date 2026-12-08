// What a template message costs (mockup web-56). Meta charges each template message by the
// type it assigned to the template, not the one proposed when it was created. Vortomi keeps
// this rate card by hand: always shown as approximate («≈») and as charged by Meta.
import type { MessageTemplate, TemplateCategory } from '../../shared/api/models';

/** Meta's rate card for Venezuela («Resto de Latinoamérica»), in US dollars per message. */
export const RATE_CARD = {
  effectiveFrom: '2026-10-01',
  prices: { marketing: 0.074, utility: 0.0113, authentication: 0.0113 } satisfies Record<TemplateCategory, number>,
} as const;

/** Each type, in the order the explanation lists them, with what it is for in plain words. */
export const TEMPLATE_TYPES: { category: TemplateCategory; text: string; tone: 'amber' | 'blue' | 'neutral'; detail: string }[] = [
  { category: 'marketing', text: 'Marketing', tone: 'amber', detail: 'Ofertas, promociones, novedades, invitar a volver a comprar.' },
  { category: 'utility', text: 'Utilidad', tone: 'blue', detail: 'Avisos de algo que el cliente pidió: su pedido, su pago, su cita.' },
  { category: 'authentication', text: 'Autenticación', tone: 'neutral', detail: 'Códigos para entrar o confirmar algo.' },
];

export const typeOf = (category: TemplateCategory) => TEMPLATE_TYPES.find((t) => t.category === category)!;

/** "≈ 0,074 $": two decimals, three when the third one matters. */
export function formatPrice(category: TemplateCategory): string {
  const price = RATE_CARD.prices[category];
  const digits = Math.round(price * 1000) % 10 === 0 ? 2 : 3;
  return `≈ ${price.toLocaleString('es-VE', { minimumFractionDigits: digits, maximumFractionDigits: digits })} $`;
}

/** How many times a Marketing message costs a Utility one ("unas 7 veces"). */
export const marketingTimesUtility = (): number => Math.round(RATE_CARD.prices.marketing / RATE_CARD.prices.utility);

/** The name people see: the one typed, or Meta's for templates made before names existed. */
export const templateTitle = (template: Pick<MessageTemplate, 'displayName' | 'name'>): string => template.displayName ?? template.name;

/** What purpose was chosen when creating it, in the editor's words. */
export type TemplatePurpose = 'notice' | 'promotion';
export const PURPOSES: { value: TemplatePurpose; category: TemplateCategory; text: string; detail: string }[] = [
  { value: 'notice', category: 'utility', text: 'Avisar algo que el cliente pidió', detail: 'Su pedido, su pago, su cita.' },
  { value: 'promotion', category: 'marketing', text: 'Ofrecer o promocionar algo', detail: 'Ofertas, descuentos, novedades.' },
];

/**
 * The type a template is charged as today. A change Meta announced whose date has passed
 * already applies, even before its webhook arrives (the server does the same).
 */
export function chargedAs(template: MessageTemplate, now: Date): TemplateCategory | null {
  if (template.pendingCategory && template.pendingCategoryAt && new Date(template.pendingCategoryAt) <= now) return template.pendingCategory;
  return template.metaCategory;
}

/** A change Meta announced and has not applied yet, or null. */
export function upcomingChange(template: MessageTemplate, now: Date): { category: TemplateCategory; at: Date } | null {
  if (!template.pendingCategory || !template.pendingCategoryAt) return null;
  const at = new Date(template.pendingCategoryAt);
  return at > now ? { category: template.pendingCategory, at } : null;
}

/** «1 ene 2027» in the company's time zone. */
export const shortDate = (date: Date | string): string =>
  new Date(date).toLocaleDateString('es-VE', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'America/Caracas' }).replace('.', '');
