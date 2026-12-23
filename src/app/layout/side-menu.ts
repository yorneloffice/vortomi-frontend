import { Injectable } from '@angular/core';
import { browserFlag } from '../core/browser-flag';

/** Whether the company panel's side menu is folded to its icons (mockup web-61). Kept in this browser. */
@Injectable({ providedIn: 'root' })
export class SideMenu {
  private readonly folded = browserFlag('vortomi-side-menu-folded');
  readonly collapsed = this.folded.on;

  toggle(): void {
    this.folded.set(!this.folded.on());
  }
}
