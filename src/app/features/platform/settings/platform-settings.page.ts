import { Component, inject, signal } from '@angular/core';
import { UnsavedChanges } from '../../../shared/ui/unsaved-changes';
import { EXCHANGE_RATE_CARD } from '../../exchange-rates/exchange-rate-card';
import { ExchangeRateSettings } from '../../settings/exchange-rate-settings';
import { AiModelsSettings } from './ai-models-settings';
import { PlatformExchangeRates } from './platform-exchange-rates';

type Tab = 'rate' | 'ai';
const TABS: { id: Tab; label: string }[] = [
  { id: 'rate', label: 'Tasa de cambio' },
  { id: 'ai', label: 'Inteligencia artificial' },
];

/**
 * Console → Ajustes: how Vortomi works as a business. «Tasa de cambio» (mockup web-36) is the same
 * screen a company has, on Vortomi's own rate; «Inteligencia artificial» (web-66), which models answer.
 */
@Component({
  selector: 'app-platform-settings-page',
  imports: [AiModelsSettings, ExchangeRateSettings],
  providers: [{ provide: EXCHANGE_RATE_CARD, useExisting: PlatformExchangeRates }],
  template: `
    <header class="page-top">
      <h1>Ajustes</h1>
      <span class="sub">Cómo funciona Vortomi como negocio</span>
    </header>
    <nav class="tabs-line tabs" role="tablist" aria-label="Secciones de ajustes">
      @for (t of tabs; track t.id) {
        <button type="button" role="tab" [class.on]="tab() === t.id" [attr.aria-selected]="tab() === t.id" (click)="select(t.id)">{{ t.label }}</button>
      }
    </nav>
    <div class="page-body">
      @if (tab() === 'ai') { <app-ai-models-settings /> } @else { <app-exchange-rate-settings /> }
    </div>
  `,
  styles: `
    :host { display: flex; flex-direction: column; height: 100%; min-height: 0; }
    .tabs { padding: 0 16px; background: var(--color-surface); flex-shrink: 0; }
  `,
})
export class PlatformSettingsPage {
  private readonly unsaved = inject(UnsavedChanges);
  protected readonly tabs = TABS;
  protected readonly tab = signal<Tab>('rate');

  /** Changing tab closes the current form: ask first if it has unsaved changes. */
  protected async select(tab: Tab): Promise<void> {
    if (tab !== this.tab() && (await this.unsaved.mayLeave())) this.tab.set(tab);
  }
}
