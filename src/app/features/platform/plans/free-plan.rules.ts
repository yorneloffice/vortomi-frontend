import type { FreePlanSettings } from '../../../shared/api/subscriptions';
import type { MenuOption } from '../../../shared/ui/select-menu';

export const MAX_FREE_DAYS = 365;

/** «¿Cuánto dura?»: the usual lengths, any other number of days, or no end. */
export const DURATIONS: MenuOption[] = [
  { value: '7', label: '7 días' },
  { value: '15', label: '15 días' },
  { value: '30', label: '30 días' },
  { value: 'other', label: 'Otra cantidad de días' },
  { value: 'forever', label: 'Sin vencimiento' },
];

/** What the form holds: the length chosen, and the days as typed for «Otra cantidad». */
export interface FreePlanDraft {
  enabled: boolean;
  name: string;
  duration: string;
  days: string;
  benefits: string[];
}

export function freePlanDraft(s: FreePlanSettings): FreePlanDraft {
  const listed = DURATIONS.some((d) => d.value === String(s.days));
  return {
    enabled: s.enabled,
    name: s.name,
    duration: s.days === null ? 'forever' : listed ? String(s.days) : 'other',
    days: s.days === null || listed ? '' : String(s.days),
    benefits: [...s.benefits],
  };
}

/** The settings to save, or what to fix first in plain words. */
export function readFreePlan(draft: FreePlanDraft): { input: FreePlanSettings } | { problem: string } {
  const name = draft.name.trim();
  if (name.length < 2) return { problem: 'Escribe el nombre del plan.' };
  const days = draft.duration === 'forever' ? null : Number(draft.duration === 'other' ? draft.days.trim() : draft.duration);
  if (days !== null && (!Number.isInteger(days) || days < 1 || days > MAX_FREE_DAYS)) return { problem: `Escribe cuántos días dura: un número entero del 1 al ${MAX_FREE_DAYS}.` };
  return { input: { enabled: draft.enabled, name, days, benefits: draft.benefits.map((b) => b.trim()).filter(Boolean) } };
}

/** «7 días desde que conecta su primer número», for the card. */
export function freePlanLength(days: number | null): string {
  if (days === null) return 'Sin vencimiento.';
  return `${days === 1 ? '1 día' : `${days} días`} desde que conecta su primer número.`;
}
