import { emailChangeProblem, emailChangeReady, looksLikeEmail } from './member-email.rules';

describe('«Cambiar correo» rules (mockup web-55)', () => {
  const current = 'marta.ruiz@gmail.com';

  it('accepts only the shape of an address', () => {
    expect(looksLikeEmail(' jose.perez@gmail.com ')).toBe(true);
    expect(looksLikeEmail('jose.perez@gmial')).toBe(false);
    expect(looksLikeEmail('jose perez@gmail.com')).toBe(false);
  });

  it('says nothing until both boxes are filled', () => {
    expect(emailChangeProblem(current, 'nueva@gmail.com', '')).toBeNull();
    expect(emailChangeReady(current, 'nueva@gmail.com', '')).toBe(false);
  });

  it('asks for a valid, new address typed the same twice (case and spaces aside)', () => {
    expect(emailChangeProblem(current, 'nueva@gmail', 'nueva@gmail')).toBe('Ese correo no parece válido.');
    expect(emailChangeProblem(current, ' Marta.Ruiz@Gmail.com', 'marta.ruiz@gmail.com')).toBe('Es el mismo correo que ya tiene.');
    expect(emailChangeProblem(current, 'nueva@gmail.com', 'nuevo@gmail.com')).toBe('Los dos correos no coinciden.');
    expect(emailChangeReady(current, 'Nueva@Gmail.com ', 'nueva@gmail.com')).toBe(true);
  });
});
