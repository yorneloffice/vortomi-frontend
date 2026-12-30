import { Component } from '@angular/core';
import { Icon } from '../shared/ui/icon';

/** The first screen could not be opened (no connection, or the server fell): said plainly, with the way out. */
@Component({
  selector: 'app-boot-failed',
  imports: [Icon],
  template: `
    <div class="form-alert" role="alert"><app-icon name="alert" /><span>No pudimos abrir Vortomi. Revisa tu conexión y vuelve a intentarlo.</span></div>
    <button type="button" class="btn btn--primary" (click)="reload()"><span>Recargar</span></button>
  `,
  styles: `:host { position: fixed; inset: 0; display: grid; place-content: center; justify-items: center; gap: 16px; padding: 20px; background: var(--color-canvas); }`,
})
export class BootFailed {
  protected reload(): void {
    location.reload();
  }
}
