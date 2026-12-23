import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { browserFlag } from '../../core/browser-flag';

/** Same limit as $bp-tablet (styles/_mixins.scss): below it there is no room beside the chat. */
const NARROW = '(max-width: 1200px)';

/**
 * Whether the customer card is open in the inbox (mockup web-62); closed by default.
 *  - Wide screen: beside the chat, and this browser remembers it.
 *  - Narrow screen: over the chat, only for the conversation it was opened in.
 */
@Injectable({ providedIn: 'root' })
export class ContactCard {
  private readonly beside = browserFlag('vortomi-contact-card');
  private readonly over = signal(false);
  private readonly narrow = signal(false);

  /** It covers the chat instead of sitting beside it. */
  readonly covers = this.narrow.asReadonly();
  readonly open = computed(() => (this.narrow() ? this.over() : this.beside.on()));

  constructor() {
    const media = typeof matchMedia === 'function' ? matchMedia(NARROW) : null;
    if (!media) return;
    const update = () => this.narrow.set(media.matches);
    update();
    media.addEventListener('change', update);
    inject(DestroyRef).onDestroy(() => media.removeEventListener('change', update));
  }

  show(): void {
    this.setOpen(true);
  }

  hide(): void {
    this.setOpen(false);
  }

  /** Another conversation: what covered the previous chat goes away. */
  uncover(): void {
    this.over.set(false);
  }

  private setOpen(open: boolean): void {
    if (this.narrow()) this.over.set(open);
    else this.beside.set(open);
  }
}
