import { Injectable, inject } from '@angular/core';
import { ApiClient } from '../../../core/api/api-client';
import { API_CONFIG } from '../../../core/api/api-config';
import { Clock } from '../../../core/clock';
import type { ApiAiModel, ApiAiModelTest } from '../../../shared/api/contract';
import type { ModelChoice } from './ai-models.rules';

/** Which models answer in every company, against /platform/ai-models (mockup web-66). In memory in the preview. */
@Injectable({ providedIn: 'root' })
export class PlatformAiModels {
  private readonly api = inject(ApiClient);
  private readonly clock = inject(Clock);
  private readonly live = inject(API_CONFIG).mode === 'api';
  private preview: ApiAiModel[] = [
    this.sample('deepseek-v4.1-flash', 'DeepSeek V4.1 Flash', 'OpenRouter', 412),
    this.sample('cloudflare-gemma-4-26b-a4b-it', 'Gemma 4', 'Cloudflare', 6),
    this.sample('gemini-3.5-flash-lite', 'Gemini 3.5 Flash-Lite', 'Google', 0),
  ];

  async read(): Promise<ApiAiModel[]> {
    return this.live ? (await this.api.get<{ models: ApiAiModel[] }>('platform/ai-models')).models : this.preview;
  }

  async save(models: ModelChoice[]): Promise<ApiAiModel[]> {
    if (this.live) return (await this.api.put<{ models: ApiAiModel[] }>('platform/ai-models', { models })).models;
    const switched = { switchedAt: this.clock.now().toISOString(), switchedBy: 'Yornel Marval' };
    return (this.preview = models.map(({ name, enabled }) => {
      const before = this.preview.find((m) => m.name === name)!;
      return { ...before, enabled, ...(before.enabled === enabled ? {} : switched) };
    }));
  }

  /** Asks it an invented question; no customer is written to. */
  async test(name: string): Promise<ApiAiModelTest> {
    if (this.live) return this.api.post<ApiAiModelTest>(`platform/ai-models/${encodeURIComponent(name)}/test`, {});
    return { question: '¿Cuánto cuesta el pan canilla y hasta qué hora abren hoy?', answer: 'El pan canilla cuesta $0,80 y hoy abrimos hasta las 7 de la noche 😊', ms: 1840, failure: null };
  }

  private sample(name: string, label: string, provider: string, answersToday: number): ApiAiModel {
    return { name, label, provider, enabled: true, hasKey: true, switchedAt: null, switchedBy: null, lastAnswerAt: this.clock.now().toISOString(), lastFailureAt: null, lastFailure: null, answersToday };
  }
}
