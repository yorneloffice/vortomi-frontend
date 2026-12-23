import { type NoticeSeverity, type PanelNotice, bySeverity, headlineOf, noNumberNotice, planNotice } from './panel-notices';

const notice = (id: string, severity: NoticeSeverity): PanelNotice => ({ id, severity, icon: 'phone', headline: `${id} falla`, title: id, detail: '', action: null, dismissable: false });

describe('the one line of notices (mockup web-59)', () => {
  it('puts the worst first and keeps the order of the rest', () => {
    const ordered = bySeverity([notice('info', 'info'), notice('plan', 'warning'), notice('a', 'stopped'), notice('ban', 'danger'), notice('b', 'stopped')]);
    expect(ordered.map((n) => n.id)).toEqual(['a', 'b', 'ban', 'plan', 'info']);
  });

  it('counts the stopped numbers, and names it when there is only one', () => {
    expect(headlineOf([notice('Ventas', 'stopped'), notice('Taller', 'stopped'), notice('plan', 'warning')])).toBe('2 números no pueden responder');
    expect(headlineOf([notice('Ventas', 'stopped'), notice('plan', 'warning')])).toBe('Ventas falla');
    expect(headlineOf([])).toBe('');
  });

  it('asks to connect the first number only to who can do it', () => {
    expect(noNumberNotice(true).action?.label).toBe('Conectar');
    expect(noNumberNotice(false).action).toBeNull();
  });

  it('sends to choose a plan, or to the subscription when there is one', () => {
    const soon = { tone: 'soon', title: 'Te quedan 5 días gratis.', detail: 'Hasta el 5 dic.', dismissable: true } as const;
    expect(planNotice(soon, false)).toMatchObject({ severity: 'warning', headline: 'Te quedan 5 días gratis', action: { label: 'Elegir plan', queryParams: { tab: 'plans' } }, dismissable: true });
    expect(planNotice({ ...soon, tone: 'overdue', title: 'Tu plan venció el 28 nov. Debes 79,00 $.' }, true)).toMatchObject({
      severity: 'danger',
      headline: 'Tu plan venció el 28 nov. Debes 79,00 $',
      action: { label: 'Ver pago', path: '/subscription' },
    });
  });
});
