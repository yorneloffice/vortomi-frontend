import { Component, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Clock } from '../../core/clock';
import { Session } from '../../core/session';
import { Workspace } from '../../core/workspace';
import { TEMPLATE_STATUS } from '../../shared/api/labels';
import type { MessageTemplate, TemplateStatus } from '../../shared/api/models';
import { Icon } from '../../shared/ui/icon';
import { Pill } from '../../shared/ui/pill';
import { chargedAs, formatPrice, marketingTimesUtility, shortDate, templateTitle, typeOf, upcomingChange } from './template-cost.rules';
import { TemplateCostsDialog } from './template-costs.dialog';
import { TemplatePreview } from './template-preview';

type StatusFilter = TemplateStatus | 'all';

/** Message templates approved by Meta, per company (mockup web-4). */
@Component({
  selector: 'app-templates-page',
  imports: [RouterLink, Icon, Pill, TemplateCostsDialog, TemplatePreview],
  templateUrl: './templates.page.html',
  styleUrl: './templates.page.scss',
})
export class TemplatesPage {
  protected readonly workspace = inject(Workspace);
  protected readonly session = inject(Session);
  private readonly router = inject(Router);
  private readonly clock = inject(Clock);

  /** ?selected=<templateId> after creating one. */
  readonly selectedId = input<string>(undefined, { alias: 'selected' });

  protected readonly labels = { status: TEMPLATE_STATUS };
  protected readonly title = templateTitle;
  protected readonly typeOf = typeOf;
  protected readonly price = formatPrice;
  protected readonly date = shortDate;
  protected readonly timesUtility = marketingTimesUtility();
  /** «¿Cuánto cuesta cada tipo?» is open. */
  protected readonly showCosts = signal(false);
  protected readonly filter = signal<StatusFilter>('all');
  protected readonly filters: { id: StatusFilter; label: string }[] = [
    { id: 'all', label: 'Todas' },
    { id: 'approved', label: 'Aprobadas' },
    { id: 'pending', label: 'En revisión' },
    { id: 'rejected', label: 'Rechazadas' },
  ];
  private readonly picked = signal<string | null>(null);

  protected readonly list = computed(() =>
    this.workspace.templates().filter((t) => this.filter() === 'all' || t.status === this.filter()),
  );
  protected readonly selected = computed(() => {
    const id = this.picked() ?? this.selectedId();
    return this.workspace.templates().find((t) => t.id === id) ?? this.list()[0] ?? null;
  });

  /** Changes Meta announced and has not applied yet: a banner for admins until the date. */
  protected readonly announced = computed(() =>
    this.workspace
      .templates()
      .map((template) => ({ template, change: upcomingChange(template, this.clock.now()) }))
      .filter((row) => row.change !== null),
  );

  protected charged(template: MessageTemplate) {
    return chargedAs(template, this.clock.now());
  }

  protected upcoming(template: MessageTemplate) {
    return upcomingChange(template, this.clock.now());
  }

  protected count(id: StatusFilter): number {
    return this.workspace.templates().filter((t) => id === 'all' || t.status === id).length;
  }

  protected pick(template: MessageTemplate): void {
    this.picked.set(template.id);
  }

  protected fixRejected(template: MessageTemplate): void {
    void this.router.navigate(['/templates/new'], { queryParams: { from: template.id } });
  }
}
