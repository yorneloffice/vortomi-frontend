import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { toApiFailure } from '../../../core/api/api-error';
import { Icon } from '../../../shared/ui/icon';
import { NumericInput } from '../../../shared/ui/numeric-input';
import { SelectMenu } from '../../../shared/ui/select-menu';
import { Skeleton } from '../../../shared/ui/skeleton';
import { Switch } from '../../../shared/ui/switch';
import { Toaster } from '../../../shared/ui/toaster';
import { UnsavedChanges } from '../../../shared/ui/unsaved-changes';
import { BenefitsEditor, withPending } from './benefits-editor';
import { DURATIONS, type FreePlanDraft, freePlanDraft, readFreePlan } from './free-plan.rules';
import { PlatformFreePlan } from './platform-free-plan';

const LIST = '/platform/subscriptions';
const LIST_QUERY = { tab: 'plans' };

/**
 * «Plan gratuito» (mockup web-57): whether each new company gets it, its name, how long it lasts and
 * what it includes. A change reaches only the companies that come after it.
 */
@Component({
  selector: 'app-free-plan-form-page',
  imports: [BenefitsEditor, Icon, NumericInput, RouterLink, SelectMenu, Skeleton, Switch],
  template: `
    <header class="page-top">
      <nav class="crumbs" aria-label="Ruta"><a [routerLink]="list" [queryParams]="listQuery">Planes</a><app-icon name="chev-right" /><span>Plan gratuito</span></nav>
    </header>
    <div class="page-body">
      @if (loadError(); as message) {
        <div class="form-alert" role="alert"><app-icon name="alert" /><span class="grow">{{ message }}</span>
          <button type="button" class="btn btn--sm" (click)="load()"><span>Reintentar</span></button></div>
      } @else if (draft(); as d) {
        <h1>Plan gratuito</h1>
        <section class="card box">
          <label class="switch-row">
            <span><b>Dar este plan a cada empresa nueva</b>
              <small>{{ d.enabled ? 'Lo recibe sola al registrarse. No paga nada.' : 'Apagado: las empresas nuevas entran sin plan y eligen uno de los tuyos.' }}</small></span>
            <app-switch [checked]="d.enabled" label="Dar este plan a cada empresa nueva" (toggled)="patch({ enabled: $event })" />
          </label>
          <div class="field">
            <label for="free-name">Nombre del plan</label>
            <input id="free-name" class="input" maxlength="60" [value]="d.name" (input)="patch({ name: text($event) })" />
          </div>
          <div class="field">
            <span class="label">¿Cuánto dura?</span>
            <app-select-menu label="¿Cuánto dura?" [options]="durations" [value]="d.duration" (picked)="patch({ duration: $event })" />
          </div>
          @if (d.duration === 'other') {
            <div class="field">
              <label for="free-days">Cantidad de días</label>
              <input id="free-days" class="input" appNumeric="quantity" [decimals]="0" inputmode="numeric" maxlength="3" placeholder="Ej.: 45" [value]="d.days" (input)="patch({ days: text($event) })" />
            </div>
          }
          @if (d.duration === 'forever') {
            <p class="form-alert warn"><app-icon name="alert" /><span>Estas empresas usarán el agente gratis para siempre, y ese costo lo paga Vortomi.</span></p>
          } @else {
            <p class="field-hint">Los días empiezan cuando la empresa conecta su primer número.</p>
          }
          <app-benefits-editor label="Qué incluye (lo que lee la empresa)" [benefits]="d.benefits" (benefitsChange)="patch({ benefits: $event })" [(pending)]="newBenefit" />
          <p class="field-hint">El cambio vale para las empresas nuevas. Las que ya tienen su plan gratuito lo conservan igual.</p>
          @if (error(); as message) { <p class="form-alert" role="alert"><app-icon name="alert" />{{ message }}</p> }
          <footer class="actions">
            <a class="btn btn--ghost" [routerLink]="list" [queryParams]="listQuery"><span>Cancelar</span></a>
            <button type="button" class="btn btn--primary" [disabled]="saving()" [attr.aria-busy]="saving()" (click)="save()"><app-icon name="check" /><span>Guardar</span></button>
          </footer>
        </section>
      } @else {
        <section class="card box"><app-skeleton kind="form" [rows]="4" /></section>
      }
    </div>
  `,
  styleUrls: ['../../../shared/ui/section.scss'],
  styles: `
    :host { display: flex; flex-direction: column; height: 100%; min-height: 0; }
    .crumbs { display: flex; align-items: center; gap: 6px; font-size: 13.5px; color: var(--color-text-muted); --icon-size: 14px; }
    .crumbs a:hover { color: var(--color-primary-text); }
    .crumbs span { color: var(--color-text); font-weight: 500; }
    h1 { font-size: 22px; font-weight: 700; letter-spacing: -0.3px; margin-bottom: 16px; }
    .box { max-width: 640px; }
    .switch-row { display: flex; align-items: center; gap: 16px; cursor: pointer; }
    .switch-row span { flex: 1; }
    .switch-row b { display: block; font-size: 15.5px; font-weight: 600; }
    .switch-row small { font-size: 13px; color: var(--color-text-muted); }
    .form-alert { align-items: center; }
    .grow { flex: 1; }
  `,
})
export class FreePlanFormPage {
  private readonly remote = inject(PlatformFreePlan);
  private readonly toaster = inject(Toaster);
  private readonly router = inject(Router);

  protected readonly list = LIST;
  protected readonly listQuery = LIST_QUERY;
  protected readonly durations = DURATIONS;

  /** Null while it loads. */
  protected readonly draft = signal<FreePlanDraft | null>(null);
  protected readonly newBenefit = signal('');
  protected readonly loadError = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly saving = signal(false);
  private readonly baseline = signal('null');
  private readonly dirty = computed(() => JSON.stringify(this.draft()) !== this.baseline() || !!this.newBenefit().trim());

  constructor() {
    inject(UnsavedChanges).track(this.dirty);
    void this.load();
  }

  protected async load(): Promise<void> {
    this.loadError.set(null);
    try {
      const draft = freePlanDraft(await this.remote.read());
      this.baseline.set(JSON.stringify(draft));
      this.draft.set(draft);
    } catch (error) {
      this.loadError.set(toApiFailure(error).message);
    }
  }

  protected text(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected patch(change: Partial<FreePlanDraft>): void {
    this.draft.update((d) => d && { ...d, ...change });
    this.error.set(null);
  }

  protected async save(): Promise<void> {
    const draft = this.draft();
    if (!draft || this.saving()) return;
    const read = readFreePlan({ ...draft, benefits: withPending(draft.benefits, this.newBenefit()) });
    if ('problem' in read) return this.error.set(read.problem);
    this.saving.set(true);
    try {
      await this.remote.save(read.input);
      this.newBenefit.set('');
      this.baseline.set(JSON.stringify(this.draft()));
      this.toaster.show('Plan gratuito guardado.');
      await this.router.navigate([LIST], { queryParams: LIST_QUERY });
    } catch (error) {
      this.error.set(toApiFailure(error).message);
    } finally {
      this.saving.set(false);
    }
  }
}
