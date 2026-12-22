import { Injectable, inject } from '@angular/core';
import { ApiClient } from '../../../core/api/api-client';
import { API_CONFIG } from '../../../core/api/api-config';
import type { FreePlanSettings } from '../../../shared/api/subscriptions';

/** The free plan every new company gets, against /platform/free-plan (mockup web-57). In memory in the preview. */
@Injectable({ providedIn: 'root' })
export class PlatformFreePlan {
  private readonly api = inject(ApiClient);
  private readonly live = inject(API_CONFIG).mode === 'api';
  private preview: FreePlanSettings = { enabled: true, name: 'Gratis', days: 7, benefits: ['Todo el panel de Vortomi', 'Agente que responde a tus clientes'] };

  async read(): Promise<FreePlanSettings> {
    return this.live ? this.api.get<FreePlanSettings>('platform/free-plan') : this.preview;
  }

  async save(input: FreePlanSettings): Promise<FreePlanSettings> {
    if (this.live) return this.api.put<FreePlanSettings>('platform/free-plan', input);
    return (this.preview = input);
  }
}
