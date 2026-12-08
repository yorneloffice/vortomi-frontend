import { Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import type { Id } from '../../shared/api/models';
import { Dialog } from '../../shared/ui/dialog';
import { Icon } from '../../shared/ui/icon';
import { emailChangeProblem, emailChangeReady } from './member-email.rules';
import { PlatformData } from './platform.data';

/** The person whose address changes, as the company's page knows them. */
export interface EmailOwner {
  userId: Id;
  name: string;
  email: string;
  /** The other companies they are in: the address changes there too. */
  otherCompanies: string[];
}

/**
 * «Cambiar correo» of a company's person, from the console (mockup web-55): a misspelt address or a
 * person who changed it. Typed twice, because nobody verifies it and a mistake would lock them out.
 * It is the account's address: if they are in other companies, the window says so before.
 */
@Component({
  selector: 'app-change-email-dialog',
  imports: [Dialog, Icon],
  template: `
    <app-dialog [open]="open()" [title]="'Cambiar el correo de ' + person().name" [locked]="saving()" (closed)="closed.emit()">
      @if (error(); as message) {
        <div class="form-alert" role="alert"><app-icon name="alert" />{{ message }}</div>
      }
      <form class="fields" (submit)="change($event)" novalidate>
        <div class="field">
          <span class="label">Correo actual</span>
          <p class="current">{{ person().email }}</p>
        </div>
        <div class="field">
          <label for="ce-new">Correo nuevo</label>
          <input id="ce-new" class="input" type="email" autocomplete="off" [value]="next()" (input)="next.set(value($event))" />
        </div>
        <div class="field">
          <label for="ce-repeat">Escríbelo otra vez</label>
          <input id="ce-repeat" class="input" type="email" autocomplete="off" (paste)="$event.preventDefault()" [value]="repeated()" (input)="repeated.set(value($event))" />
          <p class="field-hint">{{ problem() ?? 'Así no queda mal escrito: si queda mal, no podría entrar.' }}</p>
        </div>
      </form>
      @if (person().otherCompanies.length) {
        <p class="form-alert warn"><app-icon name="alert" /><span><b>{{ firstName() }} también está en {{ others() }}.</b> El correo cambia para entrar a todas sus empresas.</span></p>
      }
      <p class="form-alert info"><app-icon name="info" />Su contraseña no cambia. Se cierran las sesiones que tenga abiertas y entra de nuevo con el correo nuevo. Queda anotado en la actividad de la consola.</p>
      <ng-container dialog-actions>
        <button type="button" class="btn" [disabled]="saving()" (click)="closed.emit()">Cancelar</button>
        <button type="button" class="btn btn--primary" [disabled]="!ready() || saving()" [attr.aria-busy]="saving()" (click)="change()"><span>Cambiar correo</span></button>
      </ng-container>
    </app-dialog>
  `,
  styles: `
    .fields { display: flex; flex-direction: column; gap: 14px; margin-bottom: 14px; }
    .current { margin: 0; padding: 9px 12px; border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-surface-muted); font-size: 14px; }
    .form-alert { margin-bottom: 12px; }
  `,
})
export class ChangeEmailDialog {
  private readonly data = inject(PlatformData);

  readonly tenantId = input.required<Id>();
  readonly person = input.required<EmailOwner>();
  readonly open = input(false);
  readonly closed = output<void>();
  readonly changed = output<string>();

  protected readonly next = signal('');
  protected readonly repeated = signal('');
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly problem = computed(() => emailChangeProblem(this.person().email, this.next(), this.repeated()));
  protected readonly ready = computed(() => emailChangeReady(this.person().email, this.next(), this.repeated()));
  protected readonly firstName = computed(() => this.person().name.split(' ')[0] ?? this.person().name);
  protected readonly others = computed(() => {
    const names = this.person().otherCompanies;
    return names.length > 1 ? `${names.slice(0, -1).join(', ')} y ${names.at(-1)}` : names[0];
  });

  constructor() {
    effect(() => {
      if (!this.open()) return;
      untracked(() => {
        this.next.set('');
        this.repeated.set('');
        this.error.set(null);
      });
    });
  }

  protected value(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected async change(event?: Event): Promise<void> {
    event?.preventDefault();
    if (!this.ready() || this.saving()) return;
    this.saving.set(true);
    this.error.set(null);
    const failure = await this.data.changeMemberEmail(this.tenantId(), this.person().userId, this.next());
    this.saving.set(false);
    if (failure) this.error.set(failure);
    else this.changed.emit(this.next().trim().toLowerCase());
  }
}
