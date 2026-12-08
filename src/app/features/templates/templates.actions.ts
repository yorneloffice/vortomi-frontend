import { Injectable, inject } from '@angular/core';
import { ApiClient } from '../../core/api/api-client';
import { API_CONFIG } from '../../core/api/api-config';
import { toApiFailure } from '../../core/api/api-error';
import { Clock } from '../../core/clock';
import { CompanyData } from '../../core/company-data';
import { Session } from '../../core/session';
import type { ApiTemplate } from '../../shared/api/contract';
import { toTemplate } from '../../shared/api/mappers';
import type { MessageTemplate } from '../../shared/api/models';
import { newId } from '../../shared/api/mock-db';
import { Toaster } from '../../shared/ui/toaster';
import { PURPOSES } from './template-cost.rules';
import { type TemplateDraft, simulateReview, templateVariables } from './templates.rules';

/** Simulated time Meta takes to review; in reality minutes to a day. */
const REVIEW_MS = 3500;

/** Demo only: what the technical name would look like (the server builds the real one). */
const technicalName = (displayName: string): string =>
  displayName
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'template';

@Injectable({ providedIn: 'root' })
export class TemplatesActions {
  private readonly company = inject(CompanyData);
  private readonly session = inject(Session);
  private readonly toaster = inject(Toaster);
  private readonly clock = inject(Clock);
  private readonly api = inject(API_CONFIG).mode === 'api' ? inject(ApiClient) : null;

  /**
   * Sends the template to Meta's review. 'api' mode: the server stores it, builds the
   * technical name and submits it; null when it refused (its reason is shown).
   */
  async submit(draft: TemplateDraft): Promise<MessageTemplate | null> {
    const tenantId = this.session.tenant()?.id ?? '';
    if (this.api) {
      try {
        const examples = [...templateVariables(draft.body)].sort((a, b) => a - b).map((n) => draft.examples[n - 1]?.trim() ?? '');
        const row = await this.api.post<ApiTemplate>(this.api.company(tenantId, 'templates'), {
          displayName: draft.displayName.trim(),
          purpose: draft.purpose,
          language: draft.language,
          body: draft.body.trim(),
          bodyExample: examples,
        });
        const template = toTemplate(tenantId, row);
        this.company.templates.upsert(template);
        return template;
      } catch (error) {
        this.toaster.show(toApiFailure(error).message, 'info');
        return null;
      }
    }
    return this.submitLocal(tenantId, draft);
  }

  /** Demo: it starts as "pending" and the fake Meta answers a few seconds later. */
  private submitLocal(tenantId: string, draft: TemplateDraft): MessageTemplate {
    const category = PURPOSES.find((p) => p.value === draft.purpose)!.category;
    const template: MessageTemplate = {
      id: newId('tpl'),
      tenantId,
      name: technicalName(draft.displayName),
      displayName: draft.displayName.trim(),
      category,
      metaCategory: null,
      pendingCategory: null,
      pendingCategoryAt: null,
      approvedAt: null,
      language: draft.language,
      status: 'pending',
      rejectionReason: null,
      body: draft.body.trim(),
    };
    this.company.templates.upsert(template);
    setTimeout(() => {
      const review = simulateReview(draft);
      const approved = review.status === 'approved';
      this.company.templates.patch(template.id, {
        status: review.status,
        rejectionReason: approved ? null : review.reason,
        metaCategory: approved ? category : null,
        approvedAt: approved ? this.clock.now().toISOString() : null,
      });
      this.toaster.show(approved ? `Meta aprobó «${template.displayName}»` : `Meta rechazó «${template.displayName}»`, approved ? 'success' : 'info');
    }, REVIEW_MS);
    return template;
  }
}
