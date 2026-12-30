import { Component, computed, inject, input, output, signal, type OnInit } from '@angular/core';
import { API_CONFIG } from '../../core/api/api-config';
import { toApiFailure } from '../../core/api/api-error';
import { Session } from '../../core/session';
import type { OrderDetail, PaymentMethod } from '../../shared/api/models';
import { formatUsdCents } from '../../shared/format/money';
import { Icon } from '../../shared/ui/icon';
import { NumericInput } from '../../shared/ui/numeric-input';
import { type MenuOption, SelectMenu } from '../../shared/ui/select-menu';
import { Toaster } from '../../shared/ui/toaster';
import { InventoryData } from '../inventory/inventory.data';
import { SALE_UNIT, takesDecimals } from '../inventory/sale-units';
import { PaymentMethodsRemote } from '../payment-methods/payment-methods-remote';
import { OrdersRemote } from './orders-remote';
import { lineCents } from './orders.models';
import { ProductField } from './product-field';
import { type PurchaseDraft, type PurchaseOption, draftOf, emptyDraft, linesOf, optionsFrom, withName, withOption } from './purchase.rules';

const MAX_LINES = 20;
const NO_METHOD = 'none';

/**
 * «Qué compró» (mockup web-67): what an order opened by a payment is for, written by a person when
 * the chat did not make it clear, or corrected. Starts from what the order has and is not touched
 * again by its reloads, so nothing typed is lost.
 */
@Component({
  selector: 'app-order-lines-form',
  imports: [Icon, NumericInput, ProductField, SelectMenu],
  template: `
    @if (!order().lines.length) {
      <p class="form-alert warn"><app-icon name="alert" /><span>En el chat no quedó claro qué compró. Complétalo para poder confirmar.</span></p>
    }
    @for (d of drafts(); track $index; let i = $index) {
      <fieldset>
        @if (drafts().length > 1) {
          <div class="top"><legend>Producto {{ i + 1 }}</legend>
            <button type="button" class="icon-btn danger" [attr.aria-label]="'Quitar el producto ' + (i + 1)" (click)="remove(i)"><app-icon name="trash" /></button></div>
        }
        <div class="field">
          <label [for]="'product-' + i">Producto</label>
          <app-product-field [fieldId]="'product-' + i" [value]="d.name" [options]="options()" (typed)="change(i, named(d, $event))" (picked)="change(i, chosen(d, $event))" />
        </div>
        <div class="field">
          <label [for]="'quantity-' + i">Cantidad{{ d.saleUnit === 'unit' ? '' : ' (' + unit[d.saleUnit].many + ')' }}</label>
          <input class="input" [id]="'quantity-' + i" appNumeric="quantity" [decimals]="decimals(d)" inputmode="decimal" autocomplete="off" [value]="d.quantity" (input)="change(i, { ...d, quantity: text($event) })" />
        </div>
        <div class="field">
          <label [for]="'price-' + i">Precio de cada uno ($)</label>
          <input class="input" [id]="'price-' + i" appNumeric="money" inputmode="decimal" autocomplete="off" placeholder="Ej. 14,00" [value]="d.price" (input)="change(i, { ...d, price: text($event) })" />
        </div>
      </fieldset>
    }
    @if (drafts().length < maxLines) {
      <button type="button" class="btn btn--sm add" (click)="add()"><app-icon name="plus" /><span>Agregar otro producto</span></button>
    }
    @if (methodOptions().length > 1) {
      <div class="field">
        <span class="label">Cómo pagó</span>
        <app-select-menu label="Cómo pagó" [options]="methodOptions()" [value]="method()" (picked)="pickMethod($event)" />
      </div>
    }
    @if (total(); as sum) { <p class="total"><span>Total</span><b>{{ sum }}</b></p> }
    <div class="actions">
      @if (order().lines.length) { <button type="button" class="btn btn--ghost" [disabled]="saving()" (click)="closed.emit()"><span>Cancelar</span></button> }
      <button type="button" class="btn" [disabled]="saving() || !lines()" [attr.aria-busy]="saving()" (click)="save()"><app-icon name="check" /><span>Guardar</span></button>
    </div>
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: 14px; }
    fieldset { border: 0; margin: 0; padding: 0; min-width: 0; display: flex; flex-direction: column; gap: 14px; }
    fieldset + fieldset { border-top: 1px solid var(--color-border); padding-top: 14px; }
    .top { display: flex; align-items: center; justify-content: space-between; }
    legend { font-size: 13px; font-weight: 600; color: var(--color-text-muted); padding: 0; }
    .label { display: block; }
    .add { align-self: flex-start; }
    .total { display: flex; justify-content: space-between; border-top: 1px solid var(--color-border); padding-top: 12px; font-size: 15px; color: var(--color-text); }
    .actions { display: flex; justify-content: flex-end; gap: 10px; }
  `,
})
export class OrderLinesForm implements OnInit {
  private readonly remote = inject(OrdersRemote);
  private readonly methodsRemote = inject(API_CONFIG).mode === 'api' ? inject(PaymentMethodsRemote) : null;
  private readonly inventory = inject(InventoryData);
  private readonly session = inject(Session);
  private readonly toaster = inject(Toaster);

  readonly order = input.required<OrderDetail>();
  /** Something was typed: the page keeps the form open even if the order gets its products meanwhile. */
  readonly touched = output<void>();
  readonly saved = output<void>();
  readonly closed = output<void>();

  protected readonly unit = SALE_UNIT;
  protected readonly maxLines = MAX_LINES;
  protected readonly named = withName;
  protected readonly chosen = withOption;
  protected readonly drafts = signal<PurchaseDraft[]>([emptyDraft()]);
  protected readonly method = signal(NO_METHOD);
  protected readonly saving = signal(false);
  private readonly methods = signal<PaymentMethod[]>([]);

  protected readonly options = computed<PurchaseOption[]>(() => optionsFrom(this.inventory.items()));
  protected readonly methodOptions = computed<MenuOption[]>(() => [
    { value: NO_METHOD, label: 'No lo sé' },
    ...this.methods()
      .filter((m) => m.isActive || m.id === this.method())
      .map((m) => ({ value: m.id, label: m.name })),
  ]);
  /** Complete and ready to save; null while something is missing. */
  readonly lines = computed(() => linesOf(this.drafts()));
  protected readonly total = computed(() => {
    const lines = this.lines();
    return lines ? formatUsdCents(lines.reduce((sum, l) => sum + lineCents(l), 0)) : null;
  });

  ngOnInit(): void {
    const { lines, paymentMethod } = this.order();
    if (lines.length) this.drafts.set(lines.map(draftOf));
    this.method.set(paymentMethod?.id ?? NO_METHOD);
    void this.loadMethods();
  }

  protected text(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected decimals(draft: PurchaseDraft): number {
    return takesDecimals(draft.saleUnit) ? 2 : 0;
  }

  protected change(index: number, draft: PurchaseDraft): void {
    this.drafts.update((list) => list.map((d, i) => (i === index ? draft : d)));
    this.touched.emit();
  }

  protected pickMethod(id: string): void {
    this.method.set(id);
    this.touched.emit();
  }

  protected add(): void {
    this.drafts.update((list) => [...list, emptyDraft()]);
    this.touched.emit();
  }

  protected remove(index: number): void {
    this.drafts.update((list) => list.filter((_, i) => i !== index));
    this.touched.emit();
  }

  /** True when what was bought is saved (the order can be confirmed). */
  async save(): Promise<boolean> {
    const tenantId = this.session.tenant()?.id;
    const lines = this.lines();
    if (!tenantId || !lines || this.saving()) return false;
    this.saving.set(true);
    try {
      await this.remote.setLines(tenantId, this.order().id, { lines, paymentMethodId: this.method() === NO_METHOD ? null : this.method() });
      this.saved.emit();
      return true;
    } catch (error) {
      this.toaster.show(toApiFailure(error).message, 'info');
      return false;
    } finally {
      this.saving.set(false);
    }
  }

  private async loadMethods(): Promise<void> {
    const tenantId = this.session.tenant()?.id;
    if (!this.methodsRemote || !tenantId) return;
    try {
      this.methods.set(await this.methodsRemote.list(tenantId));
    } catch {
      // Optional: without the list the order keeps the method it has.
    }
  }
}
