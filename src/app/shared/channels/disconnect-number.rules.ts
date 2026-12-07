/** What happens to a number's conversations when it leaves Vortomi (mockup web-54). */
export type RemovalHistory = 'keep' | 'delete';

export interface RemovalChoice {
  history: RemovalHistory;
  /** The number's last 4 digits, typed by the person. */
  lastDigits: string;
}

/** The last 4 digits of a number as shown ("+58 412-555-0100" → "0100"); the server checks the same. */
export const lastDigitsOf = (displayNumber: string): string => displayNumber.replace(/\D/g, '').slice(-4);

/** Only digits, at most 4: what the confirmation box keeps of what is typed. */
export const typedDigits = (text: string): string => text.replace(/\D/g, '').slice(0, 4);

/** The button opens only once the 4 digits match the number. */
export const digitsMatch = (displayNumber: string, typed: string): boolean => typed.length === 4 && typed === lastDigitsOf(displayNumber);
