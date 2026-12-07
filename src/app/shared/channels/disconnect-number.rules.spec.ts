import { digitsMatch, lastDigitsOf, typedDigits } from './disconnect-number.rules';

describe('disconnecting a number: the last 4 digits', () => {
  it('reads them from the number as shown', () => {
    expect(lastDigitsOf('+58 412-555-0100')).toBe('0100');
    expect(lastDigitsOf('0412-555-0101')).toBe('0101');
    expect(lastDigitsOf('+1 555-660-1436')).toBe('1436');
  });

  it('keeps only digits, four at most', () => {
    expect(typedDigits(' 01a0-09')).toBe('0100');
  });

  it('opens the button only when they match', () => {
    expect(digitsMatch('+58 412-555-0100', '0100')).toBe(true);
    expect(digitsMatch('+58 412-555-0100', '010')).toBe(false);
    expect(digitsMatch('+58 412-555-0100', '0101')).toBe(false);
  });
});
