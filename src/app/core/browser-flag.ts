import { type Signal, signal } from '@angular/core';

/** A yes/no preference of this browser (how someone likes their screen), off until they turn it on. */
export interface BrowserFlag {
  readonly on: Signal<boolean>;
  set(on: boolean): void;
}

export function browserFlag(key: string): BrowserFlag {
  const state = signal(read(key));
  return {
    on: state.asReadonly(),
    set(on) {
      state.set(on);
      try {
        if (on) localStorage.setItem(key, 'on');
        else localStorage.removeItem(key);
      } catch {
        // Storage blocked: the choice lasts until the page is reloaded.
      }
    },
  };
}

function read(key: string): boolean {
  try {
    return localStorage.getItem(key) === 'on';
  } catch {
    return false;
  }
}
