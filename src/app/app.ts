import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { BootScreen } from './core/boot-screen';
import { Theme } from './core/theme';
import { BootFailed } from './layout/boot-failed';
import { RouteProgress } from './layout/route-progress';
import { ConfirmHost } from './shared/ui/confirm';
import { ToastHost } from './shared/ui/toaster';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, BootFailed, RouteProgress, ToastHost, ConfirmHost],
  template: '<app-route-progress />@if (boot.failed()) { <app-boot-failed /> }<router-outlet /><app-toast-host /><app-confirm-host />',
})
export class App {
  // Light or dark from the first screen, following the system until the person chooses.
  protected readonly theme = inject(Theme);
  protected readonly boot = inject(BootScreen);
}
