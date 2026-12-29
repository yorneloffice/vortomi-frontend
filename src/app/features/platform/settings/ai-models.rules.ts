import type { ApiAiFailure, ApiAiModel } from '../../../shared/api/contract';
import type { Tone } from '../../../shared/api/models';
import { formatShortDate } from '../../../shared/format/date-time';
import { ago } from '../usage-overview.rules';

/** The console's clock, as in the rest of it. */
const ZONE = 'America/Caracas';

/** What the person is choosing: the ones on first, in the order they answer, then the ones off. */
export interface ModelChoice {
  name: string;
  enabled: boolean;
}

/** One model as its card shows it, with the change still to be saved if there is one. */
export interface ModelCard {
  model: ApiAiModel;
  enabled: boolean;
  /** 1 answers first; null when it is off. */
  place: number | null;
  canUp: boolean;
  canDown: boolean;
  pill: { text: string; tone: Tone };
  line: { text: string; look: 'ok' | 'bad' | 'plain' };
}

const FAILURE: Record<ApiAiFailure, (provider: string) => string> = {
  no_credit: (provider) => `se acabó el saldo en ${provider}`,
  limit: (provider) => `llegó al límite de uso de ${provider}`,
  bad_key: (provider) => `${provider} no aceptó la clave`,
  slow: () => 'tardó demasiado en responder',
  down: (provider) => `${provider} no está disponible`,
  other: () => 'no dio una respuesta que sirva',
};

/** «se acabó el saldo en OpenRouter». A reason this panel does not know yet is shown plainly. */
export const failureText = (failure: ApiAiFailure, provider: string): string => (FAILURE[failure] ?? FAILURE.other)(provider);

/** The last time it was asked, it did not answer. */
export const isFailing = (model: ApiAiModel): boolean => model.lastFailureAt !== null && (model.lastAnswerAt === null || Date.parse(model.lastFailureAt) > Date.parse(model.lastAnswerAt));

const onFirst = (choices: ModelChoice[]): ModelChoice[] => [...choices.filter((c) => c.enabled), ...choices.filter((c) => !c.enabled)];

/** What the server has, as a choice; one without its key cannot answer, so it counts as off. */
export const choicesOf = (models: ApiAiModel[]): ModelChoice[] => onFirst(models.map(({ name, enabled, hasKey }) => ({ name, enabled: enabled && hasKey })));

/** Turned on, it goes behind the ones that already answer; turned off, out of the order. */
export function toggled(choices: ModelChoice[], name: string): ModelChoice[] {
  const chosen = choices.find((c) => c.name === name);
  return chosen ? onFirst([...choices.filter((c) => c !== chosen && c.enabled), { name, enabled: !chosen.enabled }, ...choices.filter((c) => c !== chosen && !c.enabled)]) : choices;
}

/** One place up or down among the ones that are on. */
export function moved(choices: ModelChoice[], name: string, step: -1 | 1): ModelChoice[] {
  const from = choices.findIndex((c) => c.name === name);
  const [chosen, neighbour] = [choices[from], choices[from + step]];
  if (!chosen?.enabled || !neighbour?.enabled) return choices;
  return choices.map((c) => (c === chosen ? neighbour : c === neighbour ? chosen : c));
}

export const sameChoices = (a: ModelChoice[], b: ModelChoice[]): boolean => JSON.stringify(a) === JSON.stringify(b);
export const allOff = (choices: ModelChoice[]): boolean => choices.every((c) => !c.enabled);

/** The first of the saved order that is not failing: the one customers get now. */
const answeringNow = (models: ApiAiModel[]): ApiAiModel | null => models.find((m) => m.enabled && m.hasKey && !isFailing(m)) ?? null;

/** The cards in the order being chosen; how each one is doing comes from the server's list. */
export function cardsOf(models: ApiAiModel[], choices: ModelChoice[], now: Date): ModelCard[] {
  const on = choices.filter((c) => c.enabled).length;
  // In the order being chosen: whoever has only failing ones ahead.
  const answering = choices.find((c) => c.enabled && models.some((m) => m.name === c.name && !isFailing(m)))?.name;
  return choices.flatMap(({ name, enabled }, i) => {
    const model = models.find((m) => m.name === name);
    if (!model) return [];
    const saved = model.enabled && model.hasKey;
    return [{
      model,
      enabled,
      place: enabled ? i + 1 : null,
      canUp: enabled && i > 0,
      canDown: enabled && i < on - 1,
      pill: pillOf(model, enabled, i, answering === name),
      line: lineOf(model, enabled, saved, now),
    }];
  });
}

function pillOf(model: ApiAiModel, enabled: boolean, index: number, answering: boolean): ModelCard['pill'] {
  if (!model.hasKey) return { text: 'Sin clave', tone: 'amber' };
  if (!enabled) return { text: 'Apagada', tone: 'neutral' };
  if (isFailing(model)) return { text: 'Fallando', tone: 'red' };
  if (index === 0) return { text: 'Responde primero', tone: 'green' };
  return answering ? { text: 'Respondiendo ahora', tone: 'green' } : { text: 'Respaldo', tone: 'neutral' };
}

function lineOf(model: ApiAiModel, enabled: boolean, saved: boolean, now: Date): ModelCard['line'] {
  if (!model.hasKey) return { text: 'Para encenderla, primero agrega su clave en Railway.', look: 'plain' };
  if (enabled !== saved) return { text: enabled ? 'Se enciende cuando guardes.' : 'Se apaga cuando guardes.', look: 'plain' };
  if (!enabled) {
    const who = model.switchedAt && model.switchedBy ? `La apagó ${model.switchedBy} el ${formatShortDate(model.switchedAt, ZONE)}. ` : '';
    return { text: `${who}No responde aunque las otras fallen.`, look: 'plain' };
  }
  if (isFailing(model)) return { text: `Falló ${ago(model.lastFailureAt, now)}: ${failureText(model.lastFailure ?? 'other', model.provider)}.`, look: 'bad' };
  if (!model.lastAnswerAt) return { text: 'Todavía no se ha usado. Pulsa «Probar» para comprobarla.', look: 'plain' };
  const today = model.answersToday;
  return { text: today ? `Funciona. Hoy respondió ${today.toLocaleString('es-VE')} ${today === 1 ? 'mensaje' : 'mensajes'}.` : 'Funciona. Hoy no ha respondido mensajes.', look: 'ok' };
}

/** The notice above the list, about what is saved: null while the first one answers. */
export function noticeOf(models: ApiAiModel[]): string | null {
  const first = models.find((m) => m.enabled && m.hasKey);
  if (!first) return 'No hay ninguna encendida: el bot no responde en ninguna empresa.';
  if (!isFailing(first)) return null;
  const answering = answeringNow(models);
  return answering ? `${first.label} está fallando. Ahora responde ${answering.label}.` : 'Ninguna está respondiendo: los mensajes pasan al equipo de cada empresa.';
}

/** «1,8 segundos». */
export const secondsText = (ms: number): string => `${(ms / 1000).toLocaleString('es-VE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} segundos`;
