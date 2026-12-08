/** The shape of an address only: the server checks it again, and nobody verifies the mailbox. */
export const looksLikeEmail = (value: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

const normalized = (value: string) => value.trim().toLowerCase();

/** Why «Cambiar correo» cannot be pressed yet, in the person's words; null when it can. */
export function emailChangeProblem(current: string, next: string, repeated: string): string | null {
  if (!next.trim() || !repeated.trim()) return null;
  if (!looksLikeEmail(next)) return 'Ese correo no parece válido.';
  if (normalized(next) === normalized(current)) return 'Es el mismo correo que ya tiene.';
  if (normalized(next) !== normalized(repeated)) return 'Los dos correos no coinciden.';
  return null;
}

/** Both boxes filled, the same, valid and new. */
export const emailChangeReady = (current: string, next: string, repeated: string): boolean =>
  !!next.trim() && !!repeated.trim() && emailChangeProblem(current, next, repeated) === null;
