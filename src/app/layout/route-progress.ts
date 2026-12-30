import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { BootScreen } from '../core/boot-screen';

/**
 * A thin line across the top while the next screen opens (its code and its checks), so a click on
 * the menu always answers. It waits a moment before showing: a quick change does not flash.
 */
@Component({
  selector: 'app-route-progress',
  template: `@if (!boot.visible() && router.currentNavigation()) { <div class="line" role="status" aria-label="Cargando"></div> }`,
  styles: `
    .line { position: fixed; inset: 0 0 auto; z-index: 90; height: 3px; background: var(--color-primary); transform-origin: left; pointer-events: none;
      opacity: 0; animation: show 0s 0.15s forwards, grow 8s 0.15s cubic-bezier(0.1, 0.7, 0.2, 1) both; }
    @keyframes show { to { opacity: 1; } }
    @keyframes grow { from { transform: scaleX(0.08); } to { transform: scaleX(0.95); } }
    @media (prefers-reduced-motion: reduce) { .line { animation: show 0s 0.15s forwards; } }
  `,
})
export class RouteProgress {
  protected readonly boot = inject(BootScreen);
  protected readonly router = inject(Router);
}
