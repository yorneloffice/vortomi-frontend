import { Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import type { ApiWabaLookup } from '../../shared/api/contract';
import type { Id } from '../../shared/api/models';
import { Dialog } from '../../shared/ui/dialog';
import { Icon } from '../../shared/ui/icon';
import { PlatformData } from './platform.data';
import { type NumberChoice, WabaNumberList } from './waba-number-list';

/**
 * «Conectar número» of a company already working, from the console (mockup web-55): the same steps
 * as the sign-up's, without Meta's button. The account and its token are pasted, its numbers come
 * from Meta and one is picked. A number this company took out keeping its history comes back with
 * its conversations; one of another company cannot be picked.
 */
@Component({
  selector: 'app-connect-number-dialog',
  imports: [Dialog, Icon, WabaNumberList],
  template: `
    <app-dialog [open]="open()" [title]="'Conectar número · ' + tenantName()" [locked]="saving()" (closed)="closed.emit()">
      <p class="lead">Pega la cuenta de WhatsApp de la empresa y la clave del usuario del sistema. Vortomi lee sus números de Meta.</p>
      @if (error(); as message) {
        <div class="form-alert" role="alert"><app-icon name="alert" />{{ message }}</div>
      }
      <form class="search" (submit)="search($event)" novalidate>
        <div class="field">
          <label for="kn-waba">Identificador de la cuenta de WhatsApp</label>
          <input id="kn-waba" class="input mono" inputmode="numeric" autocomplete="off" [value]="wabaId()" (input)="wabaId.set(value($event))" />
        </div>
        <div class="field">
          <label for="kn-token">Clave de acceso (usuario del sistema)</label>
          <input id="kn-token" class="input mono" type="password" autocomplete="new-password" data-1p-ignore data-lpignore="true" data-bwignore [value]="token()" (input)="token.set(value($event))" />
          <p class="field-hint">Se guarda cifrada. Nunca se muestra de nuevo.</p>
        </div>
        <button type="submit" class="btn" [disabled]="searching() || !canSearch()" [attr.aria-busy]="searching()"><app-icon name="search" /><span>Buscar números</span></button>
      </form>

      @if (found(); as list) {
        @if (list.wabaTakenBy) {
          <div class="form-alert" role="alert"><app-icon name="alert" />Esa cuenta de WhatsApp ya es de {{ list.wabaTakenBy }}.</div>
        } @else {
          <div class="field">
            <span class="label">Elige el número</span>
            <app-waba-number-list [choices]="choices()" [picked]="picked()" (pick)="pickNumber($event)" />
          </div>
          @if (picked()) {
            <div class="field">
              <label for="kn-label">Nombre en Vortomi</label>
              <input id="kn-label" class="input" maxlength="40" [value]="label()" (input)="label.set(value($event))" />
              <p class="field-hint">Así lo ve el equipo en la bandeja. Ej.: Ventas.</p>
            </div>
            @if (revives()) {
              <p class="form-alert ok"><app-icon name="check" />Esta empresa lo había desconectado: vuelve con sus conversaciones.</p>
            }
            <p class="form-alert info"><app-icon name="info" />Vortomi empieza a recibir los mensajes de esa cuenta en cuanto se conecta. El agente responde según lo que tenga configurado la empresa.</p>
          }
        }
      }
      <ng-container dialog-actions>
        <button type="button" class="btn" [disabled]="saving()" (click)="closed.emit()">Cancelar</button>
        <button type="button" class="btn btn--primary" [disabled]="!canSave()" [attr.aria-busy]="saving()" (click)="connect()"><span>Conectar número</span></button>
      </ng-container>
    </app-dialog>
  `,
  styles: `
    :host { --dialog-width: 540px; }
    .lead { margin: 0 0 14px; font-size: 14px; color: var(--color-text-muted); }
    /* One field under the other (fields stacked in dialogs). */
    .search { display: flex; flex-direction: column; gap: 14px; margin-bottom: 16px; }
    .search .btn { justify-content: center; }
    .mono { font-family: var(--font-mono); }
    .form-alert { margin-top: 12px; }
  `,
})
export class ConnectNumberDialog {
  private readonly data = inject(PlatformData);

  readonly tenantId = input.required<Id>();
  readonly tenantName = input('');
  readonly open = input(false);
  readonly closed = output<void>();
  /** Connected: whether it was a number the company had taken out (back with its conversations). */
  readonly connected = output<{ label: string; revived: boolean; subscribed: boolean }>();

  protected readonly wabaId = signal('');
  protected readonly token = signal('');
  protected readonly label = signal('');
  protected readonly found = signal<ApiWabaLookup | null>(null);
  protected readonly picked = signal<string | null>(null);
  protected readonly searching = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  /** The account and token searched last, so the number is connected with those even if the fields change after. */
  private readonly searched = signal<{ wabaId: string; token: string } | null>(null);

  protected readonly canSearch = computed(() => !!this.wabaId().trim() && this.token().trim().length >= 20);
  protected readonly choices = computed<NumberChoice[]>(() =>
    (this.found()?.numbers ?? []).map((n) => ({
      ...n,
      disabled: !!n.takenBy || n.alreadyHere,
      tag: n.takenBy ? `Es de ${n.takenBy}` : n.alreadyHere ? 'Ya está en esta empresa' : n.removedHere ? 'Desconectado por esta empresa' : 'Libre',
    })),
  );
  private readonly pickedNumber = computed(() => this.found()?.numbers.find((n) => n.phoneNumberId === this.picked()) ?? null);
  protected readonly revives = computed(() => !!this.pickedNumber()?.removedHere);
  protected readonly canSave = computed(() => !this.saving() && !!this.pickedNumber() && !!this.label().trim());

  constructor() {
    // Each time it opens: nothing typed, nothing searched.
    effect(() => {
      if (!this.open()) return;
      untracked(() => {
        this.wabaId.set('');
        this.token.set('');
        this.label.set('');
        this.found.set(null);
        this.picked.set(null);
        this.searched.set(null);
        this.error.set(null);
      });
    });
  }

  protected value(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected pickNumber(phoneNumberId: string): void {
    this.picked.set(phoneNumberId);
    // Meta's approved name as a start: the console changes it if the company calls it otherwise.
    if (!this.label().trim()) this.label.set((this.pickedNumber()?.verifiedName ?? '').slice(0, 40));
  }

  protected async search(event: Event): Promise<void> {
    event.preventDefault();
    if (this.searching() || !this.canSearch()) return;
    // Something else in the field (a browser filling it with an email) never reaches the server.
    if (!/^[\d\s]+$/.test(this.wabaId().trim())) {
      this.error.set('El identificador de la cuenta de WhatsApp lleva solo números.');
      return;
    }
    this.searching.set(true);
    this.error.set(null);
    this.picked.set(null);
    const result = await this.data.lookup(this.tenantId(), this.wabaId(), this.token());
    this.searching.set(false);
    if ('error' in result) {
      this.found.set(null);
      this.error.set(result.error);
      return;
    }
    this.found.set(result);
    this.searched.set({ wabaId: this.wabaId(), token: this.token() });
  }

  protected async connect(): Promise<void> {
    const number = this.pickedNumber();
    const searched = this.searched();
    if (!number || !searched || !this.canSave()) return;
    this.saving.set(true);
    this.error.set(null);
    const result = await this.data.connectNumber(this.tenantId(), {
      wabaId: searched.wabaId,
      accessToken: searched.token,
      phoneNumberId: number.phoneNumberId,
      displayNumber: number.displayNumber,
      label: this.label(),
    });
    this.saving.set(false);
    if ('error' in result) this.error.set(result.error);
    else this.connected.emit({ label: this.label().trim(), ...result });
  }
}
