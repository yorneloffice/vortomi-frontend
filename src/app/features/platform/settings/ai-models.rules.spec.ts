import type { ApiAiModel } from '../../../shared/api/contract';
import { allOff, cardsOf, choicesOf, failureText, moved, noticeOf, sameChoices, secondsText, toggled } from './ai-models.rules';

const now = new Date('2026-12-29T15:00:00Z');
const minutesAgo = (n: number) => new Date(now.getTime() - n * 60_000).toISOString();
const model = (name: string, change: Partial<ApiAiModel> = {}): ApiAiModel => ({
  name, label: name.toUpperCase(), provider: 'OpenRouter', enabled: true, hasKey: true, switchedAt: null, switchedBy: null,
  lastAnswerAt: minutesAgo(10), lastFailureAt: null, lastFailure: null, answersToday: 3, ...change,
});
const names = (choices: { name: string; enabled: boolean }[]) => choices.map((c) => `${c.name}${c.enabled ? '' : ' off'}`);
const cards = (models: ApiAiModel[], choices = choicesOf(models)) => cardsOf(models, choices, now);

describe('the models that answer (mockup web-66)', () => {
  it('the ones off go last, and one without its key counts as off', () => {
    expect(names(choicesOf([model('a', { enabled: false }), model('b'), model('c', { hasKey: false }), model('d')]))).toEqual(['b', 'd', 'a off', 'c off']);
  });

  it('turned on it goes behind the ones that answer; moving never leaves them', () => {
    const start = choicesOf([model('a'), model('b'), model('c', { enabled: false })]);
    expect(names(toggled(start, 'c'))).toEqual(['a', 'b', 'c']);
    expect(names(toggled(start, 'a'))).toEqual(['b', 'a off', 'c off']);
    expect(names(moved(start, 'b', -1))).toEqual(['b', 'a', 'c off']);
    for (const [name, step] of [['a', -1], ['b', 1], ['c', -1]] as const) expect(moved(start, name, step)).toBe(start);
    expect(sameChoices(toggled(toggled(start, 'c'), 'c'), start)).toBe(true);
    expect(allOff(toggled(toggled(start, 'a'), 'b'))).toBe(true);
  });

  it('says who answers first, who waits and how each one is doing', () => {
    const list = cards([model('a'), model('b', { answersToday: 0 }), model('c', { lastAnswerAt: null, answersToday: 0 })]);
    expect(list.map((c) => [c.place, c.canUp, c.canDown, c.pill.text])).toEqual([[1, false, true, 'Responde primero'], [2, true, true, 'Respaldo'], [3, true, false, 'Respaldo']]);
    expect(list.map((c) => c.line.text)).toEqual(['Funciona. Hoy respondió 3 mensajes.', 'Funciona. Hoy no ha respondido mensajes.', 'Todavía no se ha usado. Pulsa «Probar» para comprobarla.']);
    expect(noticeOf([model('a')])).toBeNull();
    const two = [model('a'), model('b')];
    expect(cards(two, moved(choicesOf(two), 'b', -1)).map((c) => c.pill.text)).toEqual(['Responde primero', 'Respaldo']);
  });

  it('when the first one fails it says why and who answers; an answer after the failure clears it', () => {
    const broken = model('a', { lastFailureAt: minutesAgo(5), lastFailure: 'no_credit' });
    const models = [broken, model('b')];
    expect(cards(models).map((c) => c.pill.text)).toEqual(['Fallando', 'Respondiendo ahora']);
    expect(cards(models)[0]?.line).toEqual({ text: 'Falló hace 5 min: se acabó el saldo en OpenRouter.', look: 'bad' });
    expect(noticeOf(models)).toBe('A está fallando. Ahora responde B.');
    expect(noticeOf([broken])).toContain('Ninguna está respondiendo');
    expect(noticeOf([{ ...broken, lastAnswerAt: minutesAgo(1) }])).toBeNull();
  });

  it('off, without key, or changed and not saved yet', () => {
    const off = model('a', { enabled: false, switchedBy: 'Luis', switchedAt: now.toISOString() });
    const keyless = model('b', { hasKey: false });
    expect(cards([off, keyless]).map((c) => c.pill.text)).toEqual(['Apagada', 'Sin clave']);
    expect(cards([off])[0]?.line.text).toContain('La apagó Luis el 29');
    expect(cards([off], toggled(choicesOf([off]), 'a'))[0]?.line.text).toBe('Se enciende cuando guardes.');
    expect(noticeOf([off, keyless])).toContain('No hay ninguna encendida');
  });

  it('a reason it does not know yet is still said', () => {
    expect(failureText('new_reason' as never, 'Google')).toBe('no dio una respuesta que sirva');
    expect(secondsText(1840)).toBe('1,8 segundos');
  });
});
