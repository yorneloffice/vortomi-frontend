import { Component, input, output } from '@angular/core';

/** One number of a WhatsApp account as a choice: whoever lists them decides its tag and whether it can be picked. */
export interface NumberChoice {
  phoneNumberId: string;
  displayNumber: string;
  verifiedName: string;
  /** «Es de Mueblería Valle», «Actual»…; null: nothing to say. */
  tag: string | null;
  disabled: boolean;
}

/**
 * The numbers Meta gave for an account, as radio buttons (the console's «Cambiar número» and
 * «Conectar número»). The numbers are never typed by hand.
 */
@Component({
  selector: 'app-waba-number-list',
  template: `
    <div class="numbers" role="radiogroup" aria-label="Números de la cuenta">
      @for (n of choices(); track n.phoneNumberId) {
        <button type="button" class="number" role="radio" [attr.aria-checked]="picked() === n.phoneNumberId" [class.on]="picked() === n.phoneNumberId"
          [disabled]="n.disabled" (click)="pick.emit(n.phoneNumberId)">
          <span class="text"><b>{{ n.displayNumber }}</b><small>{{ n.verifiedName }}</small></span>
          @if (n.tag) { <span class="tag">{{ n.tag }}</span> }
        </button>
      } @empty {
        <p class="field-hint">Esa cuenta no tiene números.</p>
      }
    </div>
  `,
  styles: `
    .numbers { display: flex; flex-direction: column; gap: 8px; }
    .number { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border: 1px solid var(--color-border-strong); border-radius: var(--radius-md);
      background: var(--color-surface); color: var(--color-text); text-align: left; cursor: pointer; }
    .number:hover:not(:disabled) { border-color: var(--color-text-faint); }
    .number.on { border-color: var(--color-primary); box-shadow: 0 0 0 1px var(--color-primary); background: var(--color-primary-softer); }
    .number:disabled { opacity: 0.6; cursor: not-allowed; }
    .text { flex: 1; display: flex; flex-direction: column; gap: 2px; }
    .text b { font-size: 14px; } .text small { font-size: 12.5px; color: var(--color-text-muted); }
    .tag { font-size: 12px; color: var(--color-text-muted); background: var(--color-surface-hover); border-radius: 6px; padding: 2px 8px; text-align: right; }
  `,
})
export class WabaNumberList {
  readonly choices = input.required<NumberChoice[]>();
  readonly picked = input<string | null>(null);
  readonly pick = output<string>();
}
