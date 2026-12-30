import { Component, ElementRef, computed, inject, input, output, signal } from '@angular/core';
import { formatUsdCents } from '../../shared/format/money';
import { FloatingPanel } from '../../shared/ui/floating-panel';
import { Icon } from '../../shared/ui/icon';
import { MENU_STYLES, normalize } from '../../shared/ui/select-menu';
import type { PurchaseOption } from './purchase.rules';

/** Enough to find one by typing; the whole inventory would not fit anyway. */
const SHOWN = 30;

/**
 * «Producto» of an order: typed freely, or chosen from the inventory as it is being typed. An empty
 * inventory leaves just the field. Arrows move, Enter chooses, Escape closes.
 */
@Component({
  selector: 'app-product-field',
  imports: [FloatingPanel, Icon],
  template: `
    <div class="box">
      <input class="input" [id]="fieldId()" maxlength="120" autocomplete="off" role="combobox" aria-autocomplete="list" [attr.aria-expanded]="open() && shown().length > 0"
        [placeholder]="options().length ? 'Elige del inventario o escríbelo' : 'Escribe qué compró'" [value]="value()"
        (focus)="show()" (click)="show()" (input)="type($event)" (keydown)="onKey($event)" />
      @if (options().length) { <app-icon name="down" class="chev" /> }
    </div>
    @if (open() && shown().length) {
      <div class="panel" appFloatingPanel>
        <ul role="listbox" aria-label="Productos del inventario">
          @for (o of shown(); track o.variantId; let i = $index) {
            <li role="option" [attr.aria-selected]="i === active()" [class.active]="i === active()" (mouseenter)="active.set(i)" (mousedown)="$event.preventDefault()" (click)="pick(o)">
              <span class="value">{{ o.name }}</span><span class="hint">{{ usd(o.priceCents) }}</span>
            </li>
          }
        </ul>
      </div>
    }
  `,
  styles: [
    MENU_STYLES,
    `
      .box { position: relative; }
      .box .input { width: 100%; padding-right: 36px; }
      .box .chev { position: absolute; right: 12px; top: 50%; transform: translateY(-50%); pointer-events: none; }
    `,
  ],
  host: { '(document:click)': 'onOutside($event)', '(focusout)': 'onLeave($event)' },
})
export class ProductField {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly fieldId = input.required<string>();
  readonly value = input('');
  readonly options = input<PurchaseOption[]>([]);
  readonly typed = output<string>();
  readonly picked = output<PurchaseOption>();

  protected readonly open = signal(false);
  protected readonly active = signal(-1);
  /** Until something is typed the whole list is offered, even with a product already chosen. */
  private readonly filtering = signal(false);
  protected readonly shown = computed(() => {
    const needle = this.filtering() ? normalize(this.value()) : '';
    return this.options()
      .filter((o) => normalize(o.name).includes(needle))
      .slice(0, SHOWN);
  });

  protected usd(cents: number): string {
    return formatUsdCents(cents);
  }

  protected show(): void {
    if (this.open()) return;
    this.filtering.set(false);
    this.active.set(-1);
    this.open.set(true);
  }

  protected type(event: Event): void {
    this.filtering.set(true);
    this.active.set(-1);
    this.open.set(true);
    this.typed.emit((event.target as HTMLInputElement).value);
  }

  protected pick(option: PurchaseOption): void {
    this.picked.emit(option);
    this.open.set(false);
  }

  protected onKey(event: KeyboardEvent): void {
    const list = this.shown();
    if (event.key === 'Escape') this.open.set(false);
    if (event.key === 'Enter') {
      const option = this.open() ? list[this.active()] : undefined;
      if (option) {
        event.preventDefault();
        this.pick(option);
      } else this.open.set(false);
    }
    if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && list.length) {
      event.preventDefault();
      if (!this.open()) return this.show();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      this.active.update((i) => (i < 0 && step < 0 ? list.length - 1 : (i + step + list.length) % list.length));
      setTimeout(() => this.host.nativeElement.querySelector('li.active')?.scrollIntoView({ block: 'nearest' }));
    }
  }

  protected onOutside(event: Event): void {
    if (!this.host.nativeElement.contains(event.target as Node)) this.open.set(false);
  }

  protected onLeave(event: FocusEvent): void {
    if (!this.host.nativeElement.contains(event.relatedTarget as Node | null)) this.open.set(false);
  }
}
