import type { SheetQuestion } from '../../shared/api/models';
import { composeSheet, keptAnswers, profileHandle, visibleQuestions } from './agent-sheets.rules';

const orders: SheetQuestion[] = [
  { id: 'to_order', kind: 'choice', show: 'list', label: '¿Trabajas por encargo?', options: [
    { value: 'both', label: 'Los dos', text: 'Tenemos productos listos y también trabajamos por encargo' },
    { value: 'ready', label: 'No', text: 'Todo lo que vendemos está listo para llevar' },
  ] },
  { id: 'lead_time', kind: 'choice', show: 'menu', label: '¿Con cuánta anticipación?', detailOf: { id: 'to_order', values: ['both'] }, options: [{ value: '2_days', label: '2 días', text: 'con 2 días de anticipación' }] },
  { id: 'deposit', kind: 'choice', show: 'menu', label: '¿Pides un abono?', detailOf: { id: 'to_order', values: ['both'] }, options: [{ value: 'none', label: 'No', text: 'sin abono' }] },
  { id: 'about', kind: 'text', label: '¿Qué hace tu negocio?', placeholder: '', maxLength: 200, text: '{value}' },
];

describe('the text a sheet gets from its answers', () => {
  it('writes one sentence per answer, with the details inside their question', () => {
    expect(composeSheet(orders, { to_order: 'both', lead_time: '2_days', deposit: 'none', about: '  vendemos   tortas. ' })).toBe(
      'Tenemos productos listos y también trabajamos por encargo, con 2 días de anticipación y sin abono. Vendemos tortas.',
    );
  });

  it('writes nothing for what was not answered', () => {
    expect(composeSheet(orders, {})).toBe('');
    expect(composeSheet(orders, { to_order: '', about: '   ' })).toBe('');
  });

  it('asks for the details only when they matter, and forgets them otherwise', () => {
    expect(visibleQuestions(orders, {}).map((q) => q.id)).toEqual(['to_order', 'about']);
    const answers = { to_order: 'ready', lead_time: '2_days', about: '' };
    expect(composeSheet(orders, answers)).toBe('Todo lo que vendemos está listo para llevar.');
    expect(keptAnswers(orders, answers)).toEqual({ to_order: 'ready' });
  });

  it('keeps what was typed as it is, even if it looks like a replacement code', () => {
    expect(composeSheet(orders, { about: 'Todo a $& y $1' })).toBe('Todo a $& y $1.');
  });
});

describe('profileHandle', () => {
  it('takes the name, the handle or the link of any network', () => {
    const typed = ['tunegocio', ' @tunegocio ', 'https://www.instagram.com/tunegocio/?hl=es', 'tiktok.com/@tunegocio', 'https://x.com/tunegocio', 't.me/tunegocio/'];
    for (const value of typed) expect(profileHandle(value)).toBe('@tunegocio');
    expect(profileHandle('  ')).toBe('');
  });

  it('leaves alone what is not a profile', () => {
    for (const value of ['https://t.me/joinchat/AbC', 'https://t.me/+AbC', 'Tu Negocio']) expect(profileHandle(value)).toBe(value);
  });
});
