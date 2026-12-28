import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Session } from '../../core/session';
import { Workspace } from '../../core/workspace';
import type { AgentSourceId } from '../agent/agent-sources';
import { AgentSettingsPage } from '../agent/agent-settings';
import { CatalogSourceSettings } from '../catalog-source/catalog-source-settings';
import { DeliverySettingsPage } from '../delivery/delivery-settings';
import { ExchangeRates } from '../exchange-rates/exchange-rates.data';
import { ReceiptSettingsPage } from '../receipts/receipt-settings';
import { CompanySettings } from './company-settings';
import { ExchangeRateSettings } from './exchange-rate-settings';
import { CustomFieldsSettings } from '../custom-fields/custom-fields-settings';
import { QuickRepliesSettings } from './quick-replies-settings';
import { StagesSettings } from './stages-settings';
import { TagsSettings } from './tags-settings';
import { BRAND } from '../../core/brand';
import { UnsavedChanges } from '../../shared/ui/unsaved-changes';

type Tab = 'company' | 'agent' | 'inventory' | 'delivery' | 'rate' | 'receipt' | 'product-fields' | 'contact-fields' | 'tags' | 'stages' | 'replies';

/** Company settings, admins only. */
@Component({
  selector: 'app-settings-page',
  imports: [AgentSettingsPage, CatalogSourceSettings, DeliverySettingsPage, ReceiptSettingsPage, CompanySettings, ExchangeRateSettings, CustomFieldsSettings, TagsSettings, StagesSettings, QuickRepliesSettings],
  template: `
    <header class="page-top">
      <h1>Ajustes</h1>
      <span class="sub">Cómo funciona {{ brand.name }} para tu empresa</span>
    </header>
    <nav class="tabs-line tabs" role="tablist" aria-label="Secciones de ajustes">
      @for (t of tabs(); track t.id) {
        <button type="button" role="tab" [class.on]="tab() === t.id" [attr.aria-selected]="tab() === t.id" (click)="select(t.id)">{{ t.label }}</button>
      }
    </nav>
    <div class="page-body">
      @switch (tab()) {
        @case ('company') { <app-company-settings /> }
        @case ('agent') { <app-agent-settings (configure)="configure($event)" /> }
        @case ('inventory') { @if (session.tenant(); as tenant) { <app-catalog-source-settings [tenantId]="tenant.id" (changed)="rates.reload()" /> } }
        @case ('delivery') { <app-delivery-settings /> }
        @case ('rate') { <app-exchange-rate-settings /> }
        @case ('receipt') { <app-receipt-settings /> }
        @case ('product-fields') { <app-custom-fields-settings entity="product" /> }
        @case ('contact-fields') { <app-custom-fields-settings entity="contact" /> }
        @case ('tags') { <app-tags-settings /> }
        @case ('stages') { <app-stages-settings /> }
        @case ('replies') { <app-quick-replies-settings /> }
      }
    </div>
  `,
  styles: `
    :host { display: flex; flex-direction: column; height: 100%; min-height: 0; }
    .tabs { padding: 0 16px; background: var(--color-surface); flex-shrink: 0; }
  `,
})
export class SettingsPage {
  protected readonly brand = BRAND;
  protected readonly session = inject(Session);
  /** «Usar la tasa de mi sistema» depends on where the products come from. */
  protected readonly rates = inject(ExchangeRates);
  private readonly workspace = inject(Workspace);
  private readonly allTabs: { id: Tab; label: string; salesOnly?: boolean }[] = [
    { id: 'company', label: 'Empresa' },
    { id: 'agent', label: 'Agente' },
    { id: 'inventory', label: 'Inventario', salesOnly: true },
    { id: 'delivery', label: 'Delivery' },
    { id: 'rate', label: 'Tasa de cambio', salesOnly: true },
    { id: 'receipt', label: 'Recibo', salesOnly: true },
    { id: 'product-fields', label: 'Datos de productos', salesOnly: true },
    { id: 'contact-fields', label: 'Datos de clientes' },
    { id: 'tags', label: 'Etiquetas' },
    { id: 'stages', label: 'Etapas del pipeline', salesOnly: true },
    { id: 'replies', label: 'Respuestas rápidas' },
  ];
  protected readonly tabs = computed(() => this.allTabs.filter((t) => !t.salesOnly || this.workspace.sells()));
  protected readonly tab = signal<Tab>('company');
  private readonly unsaved = inject(UnsavedChanges);
  private readonly router = inject(Router);

  /** Changing tab closes the current form: ask first if it has unsaved changes. */
  protected async select(tab: Tab): Promise<void> {
    if (tab !== this.tab() && (await this.unsaved.mayLeave())) this.tab.set(tab);
  }

  /** Where the agent reads each thing from: a tab of this page, or the payment methods' own page. */
  protected configure(source: AgentSourceId): void {
    if (source === 'payments') void this.router.navigateByUrl('/payment-methods');
    else void this.select(source === 'hours' ? 'company' : 'delivery');
  }
}
