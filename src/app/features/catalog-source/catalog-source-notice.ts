import { Component, effect, inject, signal, untracked } from '@angular/core';
import { Session } from '../../core/session';
import { Icon } from '../../shared/ui/icon';
import { CatalogSourceRemote } from './catalog-source-remote';

/** Above Vortomi's inventory while the agent sells from the company's own API: what is edited there does not reach customers. */
@Component({
  selector: 'app-catalog-source-notice',
  imports: [Icon],
  template: `
    @if (usesApi()) {
      <p class="form-alert warn" role="status">
        <app-icon name="server" />
        <span>El agente está usando la API de tu empresa: lo que cargues aquí no lo verá. {{ session.isTenantAdmin() ? 'Se cambia en Ajustes → Inventario.' : 'Lo cambia un administrador en Ajustes.' }}</span>
      </p>
    }
  `,
  styles: `.form-alert { margin-bottom: 14px; }`,
})
export class CatalogSourceNotice {
  private readonly remote = inject(CatalogSourceRemote);
  protected readonly session = inject(Session);
  protected readonly usesApi = signal(false);

  constructor() {
    effect(() => {
      const tenantId = this.session.tenant()?.id;
      this.usesApi.set(false);
      if (!tenantId) return;
      untracked(() => {
        // A notice only: if it cannot be read, the inventory still works.
        this.remote.usesApi(tenantId).then((uses) => { if (this.session.tenant()?.id === tenantId) this.usesApi.set(uses); }, () => undefined);
      });
    });
  }
}
