import { Component, computed, effect, input, output, signal } from '@angular/core';
import { Dialog } from '../ui/dialog';
import { Icon } from '../ui/icon';
import { type OptionCard, OptionCards } from '../ui/option-cards';
import { type RemovalChoice, type RemovalHistory, digitsMatch, typedDigits } from './disconnect-number.rules';

/** The number as the window needs it. */
export interface NumberToDisconnect {
  label: string;
  displayNumber: string;
  /** Also on the owner's WhatsApp Business app: only the phone can cut that link with Meta. */
  coexistence: boolean;
}

const HISTORY_OPTIONS: OptionCard[] = [
  {
    value: 'keep',
    label: 'Conservarlas (recomendado)',
    icon: 'inbox',
    hint: 'Quedan en la Bandeja como historial, solo para leer. Los pedidos y los reportes no cambian.',
  },
  {
    value: 'delete',
    label: 'Borrarlas también',
    icon: 'trash',
    hint: 'Se borran sus chats, contactos y archivos. Los pedidos quedan, sin el chat. No se puede deshacer.',
  },
];

/**
 * «Desconectar de Vortomi» (mockup web-54), the same window in Canales y equipo and in the console;
 * for a number already out with its history kept, the same window deletes that history.
 * It says what happens before anything is done, asks what to do with the conversations, and opens
 * its button only once the number's last 4 digits are typed. It only reports the choice: whoever
 * opens it calls the server and says how it went.
 */
@Component({
  selector: 'app-disconnect-number-dialog',
  imports: [Dialog, Icon, OptionCards],
  template: `
    <app-dialog [open]="open()" [title]="(historyOnly() ? 'Borrar historial de ' : 'Desconectar ') + number().label + ' · ' + number().displayNumber" [locked]="saving()" (closed)="closed.emit()">
      @if (historyOnly()) {
      <p class="lead">Este número ya está fuera de Vortomi y sus conversaciones quedaron como historial. Si las borras:</p>
      <ul class="effects">
        <li><app-icon name="trash" /><span>Se borran <b>sus chats, contactos y archivos</b>. Los pedidos quedan, sin el chat. <b>No se puede deshacer.</b></span></li>
        <li><app-icon name="swap" /><span>El número queda <b>libre</b>: se puede volver a conectar a esta empresa o a otra.</span></li>
      </ul>
      } @else {
      <p class="lead">Vortomi deja de usar este número. Esto es lo que pasa:</p>
      <ul class="effects">
        <li><app-icon name="x" /><span>Vortomi <b>deja de recibir y enviar</b> mensajes por este número. El agente deja de responder en él.</span></li>
        @if (number().coexistence) {
          <li><app-icon name="phone" /><span>El número <b>sigue funcionando en el teléfono</b>, en WhatsApp Business, con todos sus chats.</span></li>
        } @else {
          <li><app-icon name="phone" /><span>El número <b>sigue siendo de tu empresa</b> en Meta.</span></li>
        }
        <li><app-icon name="lock" /><span>Se borra la clave de acceso que Vortomi guardaba de ese número.</span></li>
        @if (history() === 'delete') {
          <li><app-icon name="swap" /><span>El número queda <b>libre</b>: se puede volver a conectar a esta empresa o a otra.</span></li>
        } @else {
          <li><app-icon name="swap" /><span>Se puede <b>volver a conectar</b> cuando quieras con «Conectar con WhatsApp», y sus conversaciones vuelven con él.</span></li>
        }
      </ul>

      <div class="field">
        <span class="label">¿Qué hacemos con las conversaciones de este número?</span>
        <app-option-cards label="Conversaciones del número" [options]="options" [columns]="1" [value]="history()" (picked)="pick($event)" />
      </div>
      }

      @if (number().coexistence && !historyOnly()) {
        <p class="form-alert info">
          <app-icon name="info" />
          <span>
            <b>Este número también está en el teléfono (coexistencia).</b> Para cortar del todo el enlace con Meta, el dueño debe ir en el teléfono a
            <b>WhatsApp Business → Ajustes → Cuenta → Plataforma empresarial → Desconectar</b>. Vortomi no puede hacerlo por él.
          </span>
        </p>
      }

      <div class="field">
        <label for="dn-digits">Para confirmar, escribe los 4 últimos dígitos del número</label>
        <input id="dn-digits" class="input mono" inputmode="numeric" autocomplete="off" maxlength="4" [value]="digits()" (input)="onDigits($event)" />
        <p class="field-hint">{{ historyOnly() ? 'Así nadie las borra por error.' : 'Así nadie lo desconecta por error.' }}</p>
      </div>

      @if (error(); as message) {
        <div class="form-alert" role="alert"><app-icon name="alert" />{{ message }}</div>
      }

      <div dialog-actions>
        <button type="button" class="btn" [disabled]="saving()" (click)="closed.emit()"><span>Cancelar</span></button>
        <button type="button" class="btn btn--danger" [disabled]="!ready() || saving()" [attr.aria-busy]="saving()" (click)="confirm()">
          <span>{{ historyOnly() ? 'Borrar conversaciones' : history() === 'delete' ? 'Desconectar y borrar' : 'Desconectar número' }}</span>
        </button>
      </div>
    </app-dialog>
  `,
  styles: `
    .lead { margin: 0 0 10px; font-size: 14px; color: var(--color-text-muted); }
    .effects { list-style: none; margin: 0 0 18px; padding: 0; display: flex; flex-direction: column; gap: 10px; }
    .effects li { display: flex; gap: 10px; align-items: flex-start; font-size: 13.5px; line-height: 1.45; --icon-size: 16px; }
    .effects app-icon { flex-shrink: 0; margin-top: 2px; color: var(--color-text-muted); }
    .effects li:first-child app-icon { color: var(--color-danger); }
    .form-alert { margin-bottom: 16px; }
  `,
})
export class DisconnectNumberDialog {
  readonly open = input(false);
  readonly number = input.required<NumberToDisconnect>();
  readonly saving = input(false);
  /** The number is already out with its history kept: the window only deletes that history. */
  readonly historyOnly = input(false);
  /** Why the server refused, to show inside the window. */
  readonly error = input<string | null>(null);
  readonly confirmed = output<RemovalChoice>();
  readonly closed = output<void>();

  protected readonly options = HISTORY_OPTIONS;
  protected readonly history = signal<RemovalHistory>('keep');
  protected readonly digits = signal('');
  protected readonly ready = computed(() => digitsMatch(this.number().displayNumber, this.digits()));

  constructor() {
    // Every time it opens it starts over: the safe choice and an empty box.
    effect(() => {
      if (!this.open()) return;
      this.history.set(this.historyOnly() ? 'delete' : 'keep');
      this.digits.set('');
    });
  }

  protected pick(value: string): void {
    this.history.set(value === 'delete' ? 'delete' : 'keep');
  }

  protected onDigits(event: Event): void {
    const field = event.target as HTMLInputElement;
    field.value = typedDigits(field.value);
    this.digits.set(field.value);
  }

  protected confirm(): void {
    if (this.ready() && !this.saving()) this.confirmed.emit({ history: this.history(), lastDigits: this.digits() });
  }
}
