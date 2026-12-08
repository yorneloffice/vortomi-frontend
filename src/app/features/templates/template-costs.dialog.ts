import { Component, output } from '@angular/core';
import { Dialog } from '../../shared/ui/dialog';
import { Pill } from '../../shared/ui/pill';
import { RATE_CARD, TEMPLATE_TYPES, formatPrice, shortDate } from './template-cost.rules';

/**
 * «¿Cuánto cuesta escribir con plantilla?» (mockup web-56, 2): the three types, what each is
 * for and its price, what is free and who pays. Opens from the send window and from Plantillas.
 */
@Component({
  selector: 'app-template-costs-dialog',
  imports: [Dialog, Pill],
  template: `
    <app-dialog title="¿Cuánto cuesta escribir con plantilla?" [open]="true" (closed)="closed.emit()">
      <p class="lead">Cada mensaje con plantilla se cobra una vez, según el tipo que <b>Meta</b> le asignó a la plantilla.</p>
      <ul class="types">
        @for (type of types; track type.category) {
          <li>
            <div class="row">
              <app-pill [tone]="type.tone">{{ type.text }}</app-pill>
              <b class="price">{{ price(type.category) }}</b>
            </div>
            <p class="field-hint">{{ type.detail }}</p>
          </li>
        }
      </ul>
      <p class="form-alert ok">
        <span><b>Contestar a quien escribió:</b> durante 24 horas se le responde con texto libre, sin plantilla. Cada número tiene 1.000 de esas respuestas gratis al mes; después, Meta también las cobra.</span>
      </p>
      <p class="note"><b>Quién lo paga:</b> Meta se lo cobra a la empresa, en dólares, a la tarjeta que puso en su cuenta de WhatsApp. Vortomi no cobra estos mensajes.</p>
      <p class="field-hint">Precios de Meta para Venezuela desde el {{ since }}. Con mucho volumen al mes, Meta cobra menos en Utilidad y Autenticación.</p>
      <ng-container dialog-actions>
        <button type="button" class="btn btn--primary" (click)="closed.emit()"><span>Entendido</span></button>
      </ng-container>
    </app-dialog>
  `,
  styles: `
    :host { --dialog-width: 440px; }
    .lead { color: var(--color-text-2); }
    .types { list-style: none; display: flex; flex-direction: column; gap: 12px; padding: 0; margin: 0; }
    .types li { display: flex; flex-direction: column; gap: 4px; padding-bottom: 10px; border-bottom: 1px solid var(--color-border); }
    .types li:last-child { border-bottom: 0; }
    .row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .price { font-variant-numeric: tabular-nums; }
    .note { border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 10px 12px; font-size: 13px; }
  `,
})
export class TemplateCostsDialog {
  readonly closed = output<void>();
  protected readonly types = TEMPLATE_TYPES;
  protected readonly price = formatPrice;
  protected readonly since = shortDate(`${RATE_CARD.effectiveFrom}T12:00:00Z`);
}
