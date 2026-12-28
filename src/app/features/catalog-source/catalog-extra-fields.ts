import { Component, computed, input, output, signal } from '@angular/core';
import { Icon } from '../../shared/ui/icon';
import { SelectMenu } from '../../shared/ui/select-menu';
import { type ExtraMenus, type FieldsDraft, extrasInUse, otherPriceLabel } from './catalog-source.rules';

/**
 * «Más datos» (mockup web-64): what only some APIs give, closed until asked for. The parent shows
 * it only when this API has something for it.
 */
@Component({
  selector: 'app-catalog-extra-fields',
  imports: [Icon, SelectMenu],
  template: `
    <button type="button" class="top" [attr.aria-expanded]="open()" aria-controls="catalog-extras" (click)="open.set(!open())">
      <span class="text"><b>Más datos</b><small>{{ summary() }}</small></span>
      <app-icon name="down" [class.up]="open()" />
    </button>
    @if (open()) {
      @let m = menus();
      @let f = fields();
      <div class="body" id="catalog-extras">
        @if (m.rate; as options) {
          <div class="field">
            <span class="label">Tasa del día</span>
            <app-select-menu label="Tasa del día" [options]="options" [value]="f.rate ?? ''" [searchable]="options.length > 7" (picked)="changed.emit({ rate: $event || null })" />
            <p class="field-hint">Bolívares por dólar. Se usa en lugar de la tasa de Ajustes, y ahí mismo se puede apagar.</p>
          </div>
        }
        @if (m.otherPrice; as options) {
          <div class="field">
            <span class="label">{{ otherLabel() }}</span>
            <app-select-menu [label]="otherLabel()" [options]="options" [value]="f.otherPrice ?? ''" [searchable]="options.length > 7" (picked)="changed.emit({ otherPrice: $event || null })" />
            <p class="field-hint">Elígelo solo si tu API ya lo trae calculado.</p>
          </div>
        }
        @if (m.detail; as options) {
          <div class="field">
            <span class="label">Tipo o detalle</span>
            <app-select-menu label="Tipo o detalle" [options]="options" [value]="f.detail ?? ''" [searchable]="options.length > 7" (picked)="changed.emit({ detail: $event || null })" />
            <p class="field-hint">Ayuda al agente a distinguir productos parecidos: talla, tamaño, presentación…</p>
          </div>
        }
      </div>
    }
  `,
  styles: `
    :host { display: block; border: 1px solid var(--color-border-strong); border-radius: var(--radius-md); }
    .top { display: flex; align-items: center; gap: 10px; width: 100%; padding: 12px 14px; border: 0; border-radius: inherit; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; }
    .top:hover { background: var(--color-surface-muted); }
    .top:focus-visible { outline: 2px solid var(--color-primary); outline-offset: 1px; }
    .text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
    b { font-size: 14px; font-weight: 600; }
    small { font-size: 12.5px; color: var(--color-text-muted); }
    app-icon { --icon-size: 17px; color: var(--color-text-muted); }
    app-icon.up { transform: rotate(180deg); }
    .body { display: flex; flex-direction: column; gap: 14px; padding: 14px; border-top: 1px solid var(--color-border); }
  `,
})
export class CatalogExtraFields {
  readonly menus = input.required<ExtraMenus>();
  readonly fields = input.required<FieldsDraft>();
  readonly changed = output<Partial<FieldsDraft>>();

  protected readonly open = signal(false);
  protected readonly summary = computed(() => extrasInUse(this.fields()));
  protected readonly otherLabel = computed(() => otherPriceLabel(this.fields().currency));
}
