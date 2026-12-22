import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { Day, FreePlan } from '../../shared/api/subscriptions';
import { Icon } from '../../shared/ui/icon';
import { Pill } from '../../shared/ui/pill';
import { freePlanStatus, planTitle } from './subscription.rules';

/**
 * Suscripción → Resumen of a company on its free plan (mockup web-57): waiting for its first
 * number, with days left, or with no end; what it includes, and the way to the paid plans.
 */
@Component({
  selector: 'app-subscription-free',
  imports: [Icon, Pill],
  template: `
    @let s = status();
    <div class="top"><h2>{{ title() }}</h2><app-pill tone="green" [dot]="true">Activo</app-pill></div>
    <p class="big">{{ s.headline }}</p>
    <p class="muted">{{ s.detail }}</p>
    @if (plan().benefits.length) {
      <ul>
        @for (benefit of plan().benefits; track $index) { <li><app-icon name="check" />{{ benefit }}</li> }
      </ul>
    }
    <button type="button" class="btn btn--primary" (click)="plans.emit()">Ver los planes</button>
  `,
  styles: `
    :host { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; padding: 20px 22px; }
    .top { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    h2 { font-size: 16px; font-weight: 600; }
    .big { font-size: 26px; font-weight: 700; line-height: 1.2; }
    .muted { font-size: 13.5px; color: var(--color-text-muted); line-height: 1.5; }
    ul { list-style: none; display: flex; flex-direction: column; gap: 6px; margin: 4px 0; font-size: 13.5px; color: var(--color-text-2); }
    li { display: flex; align-items: flex-start; gap: 8px; --icon-size: 15px; }
    li app-icon { flex: none; margin-top: 2px; color: var(--color-success); }
    .btn { margin-top: 6px; }
  `,
  host: { class: 'card' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SubscriptionFree {
  readonly plan = input.required<FreePlan>();
  /** Its last day; null before its first number, or with no end. */
  readonly endsOn = input.required<Day | null>();
  readonly today = input.required<Day>();
  /** «Ver los planes». */
  readonly plans = output<void>();

  protected readonly title = computed(() => planTitle(this.plan().name));
  protected readonly status = computed(() => freePlanStatus(this.plan().days, this.endsOn(), this.today()));
}
