import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { FreePlanSettings } from '../../../shared/api/subscriptions';
import { Icon } from '../../../shared/ui/icon';
import { Pill } from '../../../shared/ui/pill';
import { Skeleton } from '../../../shared/ui/skeleton';
import { freePlanLength } from './free-plan.rules';
import { PlanCard } from './plan-card';
import { PlatformFreePlan } from './platform-free-plan';

/** The free plan among Vortomi's plans (mockup web-57): what a new company gets, and «Editar». */
@Component({
  selector: 'app-free-plan-card',
  imports: [Icon, Pill, PlanCard, RouterLink, Skeleton],
  template: `
    @if (plan(); as p) {
      <app-plan-card [name]="p.name" [priceCents]="0" [description]="length(p.days)" [benefits]="p.benefits" [suspended]="!p.enabled">
        <span plan-top class="state"><app-pill [tone]="p.enabled ? 'green' : 'neutral'" [dot]="true">{{ p.enabled ? 'Activo' : 'Apagado' }}</app-pill></span>
        <footer plan-foot>
          <span>{{ p.enabled ? 'Lo recibe cada empresa nueva' : 'Las empresas nuevas no lo reciben' }}</span>
          <a class="btn btn--sm" routerLink="/platform/subscriptions/plans/free"><app-icon name="edit" /><span>Editar</span></a>
        </footer>
      </app-plan-card>
    } @else if (failed()) {
      <div class="form-alert" role="alert"><app-icon name="alert" /><span>No pudimos cargar el plan gratuito.</span>
        <button type="button" class="btn btn--sm" (click)="load()"><span>Reintentar</span></button></div>
    } @else {
      <app-skeleton kind="cards" [rows]="1" />
    }
  `,
  styles: `
    /* A grid, so the card fills the height the list gives it. */
    :host { display: grid; }
    .state { margin-left: auto; }
    footer { display: flex; align-items: center; justify-content: space-between; gap: 8px; border-top: 1px solid var(--color-border-soft); padding-top: 10px;
      font-size: 12.5px; color: var(--color-text-muted); }
    .btn { flex: none; }
    .form-alert { align-items: center; align-self: start; }
    .form-alert span { flex: 1; }
  `,
})
export class FreePlanCard {
  private readonly remote = inject(PlatformFreePlan);
  protected readonly length = freePlanLength;
  protected readonly plan = signal<FreePlanSettings | null>(null);
  protected readonly failed = signal(false);

  constructor() {
    void this.load();
  }

  protected async load(): Promise<void> {
    this.failed.set(false);
    try {
      this.plan.set(await this.remote.read());
    } catch {
      this.failed.set(true);
    }
  }
}
