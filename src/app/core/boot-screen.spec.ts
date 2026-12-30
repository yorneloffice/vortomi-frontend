import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { BootScreen } from './boot-screen';

describe('BootScreen', () => {
  beforeEach(() => {
    const boot = document.createElement('div');
    boot.id = 'boot';
    document.body.append(boot);
  });
  afterEach(() => document.getElementById('boot')?.remove());

  const start = (canOpen: () => Promise<boolean>) => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'first', canActivate: [canOpen], children: [] },
          { path: 'other', children: [] },
        ]),
      ],
    });
    return { screen: TestBed.inject(BootScreen), router: TestBed.inject(Router) };
  };

  it('stays while the first screen is being decided and leaves when it opens', async () => {
    let decide!: (open: boolean) => void;
    const { screen, router } = start(() => new Promise((resolve) => (decide = resolve)));
    const opening = router.navigateByUrl('/first');
    await vi.waitFor(() => expect(decide).toBeDefined());
    expect(document.getElementById('boot')).not.toBeNull();
    expect(screen.visible()).toBe(true);
    decide(true);
    await opening;
    expect(document.getElementById('boot')).toBeNull();
    expect(screen.visible()).toBe(false);
  });

  it('never stays forever when the first screen fails to open', async () => {
    const { screen, router } = start(() => Promise.reject(new Error('no code')));
    await router.navigateByUrl('/first').catch(() => undefined);
    expect(document.getElementById('boot')).toBeNull();
    expect(screen.failed()).toBe(true);
  });
});
