import { Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import type { Id } from '../../shared/api/models';
import { Dialog } from '../../shared/ui/dialog';
import { Icon } from '../../shared/ui/icon';
import { looksLikeEmail } from './member-email.rules';
import { PlatformData } from './platform.data';

/**
 * «Invitar persona» of a company already working, from the console (mockup web-55): an administrator,
 * as in the sign-up's last step. Agents are invited by the company itself, which decides which
 * numbers each one sees. The link comes back once; whoever opens this shows it.
 */
@Component({
  selector: 'app-invite-admin-dialog',
  imports: [Dialog, Icon],
  template: `
    <app-dialog [open]="open()" [title]="'Invitar persona · ' + tenantName()" [locked]="saving()" (closed)="closed.emit()">
      @if (error(); as message) {
        <div class="form-alert" role="alert"><app-icon name="alert" />{{ message }}</div>
      }
      <form class="fields" (submit)="invite($event)" novalidate>
        <div class="field">
          <label for="ia-name">Nombre</label>
          <input id="ia-name" class="input" maxlength="80" autocomplete="off" [value]="name()" (input)="name.set(value($event))" />
        </div>
        <div class="field">
          <label for="ia-email">Correo</label>
          <input id="ia-email" class="input" type="email" autocomplete="off" [value]="email()" (input)="email.set(value($event))" />
          <p class="field-hint">Con este correo va a entrar a Vortomi. Si ya tiene cuenta (de otra empresa), entra con la misma.</p>
        </div>
        <div class="field">
          <span class="label">Rol</span>
          <p class="role">Administrador · ve todos los números</p>
          <p class="field-hint">Los agentes los invita la empresa desde «Canales y equipo».</p>
        </div>
      </form>
      <ng-container dialog-actions>
        <button type="button" class="btn" [disabled]="saving()" (click)="closed.emit()">Cancelar</button>
        <button type="button" class="btn btn--primary" [disabled]="!ready() || saving()" [attr.aria-busy]="saving()" (click)="invite()"><span>Crear invitación</span></button>
      </ng-container>
    </app-dialog>
  `,
  styles: `
    .fields { display: flex; flex-direction: column; gap: 14px; }
    .role { margin: 0; padding: 9px 12px; border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-surface-muted); font-size: 14px; }
    .form-alert { margin-bottom: 14px; }
  `,
})
export class InviteAdminDialog {
  private readonly data = inject(PlatformData);

  readonly tenantId = input.required<Id>();
  readonly tenantName = input('');
  readonly open = input(false);
  readonly closed = output<void>();
  /** The invitation was created: its link, to show once. */
  readonly invited = output<{ link: string; name: string }>();

  protected readonly name = signal('');
  protected readonly email = signal('');
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly ready = computed(() => !!this.name().trim() && looksLikeEmail(this.email()));

  constructor() {
    effect(() => {
      if (!this.open()) return;
      untracked(() => {
        this.name.set('');
        this.email.set('');
        this.error.set(null);
      });
    });
  }

  protected value(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected async invite(event?: Event): Promise<void> {
    event?.preventDefault();
    if (!this.ready() || this.saving()) return;
    this.saving.set(true);
    this.error.set(null);
    const result = await this.data.inviteAdmin(this.tenantId(), this.name(), this.email());
    this.saving.set(false);
    if ('error' in result) this.error.set(result.error);
    else this.invited.emit({ link: result.link, name: this.name().trim() });
  }
}
