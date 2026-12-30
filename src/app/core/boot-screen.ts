import { DOCUMENT, Injectable, inject, signal } from '@angular/core';
import { NavigationEnd, NavigationError, Router } from '@angular/router';
import { filter, take } from 'rxjs';

/**
 * The start-up screen written in index.html: it covers the page while the code arrives, the session
 * is checked and the first screen opens, and leaves with that screen on. If it fails to open, the
 * panel says so instead of staying blank.
 */
@Injectable({ providedIn: 'root' })
export class BootScreen {
  private readonly document = inject(DOCUMENT);
  private readonly showing = signal(true);
  readonly visible = this.showing.asReadonly();
  /** The first screen could not be opened: there is nothing else on the page. */
  readonly failed = signal(false);

  constructor() {
    // A redirect cancels one navigation and starts another: only the end of the last one counts.
    inject(Router).events.pipe(filter((e) => e instanceof NavigationEnd || e instanceof NavigationError), take(1)).subscribe((event) => {
      this.document.getElementById('boot')?.remove();
      this.showing.set(false);
      this.failed.set(event instanceof NavigationError);
    });
  }
}
