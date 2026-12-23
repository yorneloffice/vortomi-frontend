import { composeInfo, mergeInfo, visibleQuestions } from './business-info.rules';
import { questionsFor } from './business-info.templates';

const write = (type: string, answers: Record<string, string>) => composeInfo(questionsFor(type), answers);
const ids = (type: string, answers: Record<string, string> = {}) => visibleQuestions(questionsFor(type), answers).map((q) => q.id);

describe('the agent template by business type', () => {
  it('writes one sentence per answer, with the details inside their question', () => {
    expect(write('food', { to_order: 'both', lead_time: '2_days', deposit: 'none', custom: 'flavours_and_design', address: 'Av. Bolívar, Valencia', instagram: '@caprichoscake' })).toBe(
      'Tenemos productos listos y también trabajamos por encargo, con 2 días de anticipación y sin abono. Hacemos pedidos personalizados en sabores y decoración. Estamos en Av. Bolívar, Valencia. Instagram: @caprichoscake.',
    );
  });

  it('writes nothing for what was not answered', () => {
    expect(write('food', {})).toBe('');
    expect(write('food', { to_order: '', address: '   ' })).toBe('');
    expect(write('apparel', { address: 'Valencia' })).toBe('Estamos en Valencia.');
  });

  it('asks for the details of an order only when the business takes orders, and forgets them otherwise', () => {
    expect(ids('food')).not.toContain('deposit');
    expect(ids('food', { to_order: 'only' })).toEqual(expect.arrayContaining(['lead_time', 'deposit']));
    expect(write('food', { to_order: 'ready', lead_time: '2_days', deposit: '50' })).toBe('Todo lo que vendemos está listo para llevar.');
  });

  it('says a person arranges the deposit, because orders are charged in full', () => {
    expect(write('food', { to_order: 'only', deposit: '50' })).toBe('Trabajamos solo por encargo, con un abono del 50 % que coordina una persona de la empresa.');
  });

  it('ignores the answers of another business type', () => {
    expect(write('auto_parts', { to_order: 'only', origin: 'both' })).toBe('Vendemos repuestos originales y genéricos.');
  });

  it('gives the general questions to a type without its own', () => {
    expect(ids('pharmacy')).toEqual(ids('other'));
    expect(ids('constructor')).toEqual(ids('other'));
  });

  it('cleans up what was typed', () => {
    expect(write('other', { about: '  vendemos   plantas. ', instagram: 'https://www.instagram.com/tunegocio/?hl=es' })).toBe('Vendemos plantas. Instagram: @tunegocio.');
    expect(write('other', { instagram: 'tunegocio' })).toBe('Instagram: @tunegocio.');
  });

  it('has unique ids and options, and details that point to a real answer', () => {
    for (const type of ['food', 'auto_parts', 'apparel', 'other']) {
      const questions = questionsFor(type);
      expect(new Set(questions.map((q) => q.id)).size).toBe(questions.length);
      for (const q of questions) {
        if (q.kind === 'choice') expect(new Set(q.options.map((o) => o.value)).size).toBe(q.options.length);
        const parent = q.detailOf && questions.find((p) => p.id === q.detailOf!.id);
        if (q.detailOf) expect(parent?.kind === 'choice' && q.detailOf.values.every((v) => parent.options.some((o) => o.value === v))).toBe(true);
      }
    }
  });
});

describe('adding the text to the box', () => {
  it('keeps what was written and puts the new text below', () => {
    expect(mergeInfo('', 'Nuevo.')).toBe('Nuevo.');
    expect(mergeInfo('Lo mío.\n', 'Nuevo.')).toBe('Lo mío.\n\nNuevo.');
  });

  it('corrects what the template added before, unless someone edited it', () => {
    expect(mergeInfo('Lo mío.\n\nViejo.', 'Cuesta $& más.', 'Viejo.')).toBe('Lo mío.\n\nCuesta $& más.');
    expect(mergeInfo('Lo mío.\n\nViejo editado', 'Nuevo.', 'Viejo.')).toBe('Lo mío.\n\nViejo editado\n\nNuevo.');
  });
});
