import { browserFlag } from './browser-flag';

describe('browserFlag', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('is off until someone turns it on', () => {
    expect(browserFlag('test').on()).toBe(false);
  });

  it('is remembered in this browser, on and off', () => {
    browserFlag('test').set(true);
    const again = browserFlag('test');
    expect(again.on()).toBe(true);
    again.set(false);
    expect(browserFlag('test').on()).toBe(false);
  });

  it('still changes when the browser blocks storage', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const flag = browserFlag('test');
    flag.set(true);
    expect(flag.on()).toBe(true);
  });
});
