import { Component, input, output } from '@angular/core';

/** One choice among a few, all in sight and one under the other, as in a narrow dialog. */
@Component({
  selector: 'app-radio-list',
  template: `
    <div class="list" role="radiogroup" [attr.aria-label]="label()">
      @for (o of options(); track o.value) {
        <label class="option" [class.on]="value() === o.value">
          <input type="radio" [name]="name" [checked]="value() === o.value" (change)="picked.emit(o.value)" />{{ o.label }}
        </label>
      }
    </div>
  `,
  styles: `
    .list { display: flex; flex-direction: column; gap: 7px; }
    .option { display: flex; align-items: center; gap: 10px; min-height: 42px; padding: 8px 12px; font-size: 14px; cursor: pointer;
      border: 1px solid var(--color-border-strong); border-radius: var(--radius-sm); background: var(--color-surface); }
    .option:hover { border-color: var(--color-primary); }
    .option.on { border-color: var(--color-primary); box-shadow: 0 0 0 1px var(--color-primary); background: var(--color-primary-softer); }
  `,
})
export class RadioList {
  private static nextId = 0;
  protected readonly name = `radio-list-${RadioList.nextId++}`;
  readonly options = input.required<readonly { value: string; label: string }[]>();
  readonly value = input<string | null>(null);
  readonly label = input.required<string>();
  readonly picked = output<string>();
}
