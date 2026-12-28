import { Injectable, inject } from '@angular/core';
import { ApiClient } from '../../core/api/api-client';
import type { AgentArea, AgentSettings, AgentSheet, AreaMode, Id } from '../../shared/api/models';

export type AgentBehaviour = Pick<AgentSettings, 'enabled' | 'assistantName' | 'tone' | 'schedule' | 'humanPauseMinutes'> & {
  /** The company's choice in each adjustable rule; what is left out stays as it was. */
  ruleChoices?: Readonly<Record<string, string>>;
};
export type AgentSheetInput = Omit<AgentSheet, 'id' | 'templateId'>;

/** «Ajustes → Agente» against vortomi-backend ('api' mode). Admins only. */
@Injectable({ providedIn: 'root' })
export class AgentRemote {
  private readonly api = inject(ApiClient);

  get(tenantId: Id): Promise<AgentSettings> {
    return this.api.get<AgentSettings>(this.path(tenantId));
  }

  saveBehaviour(tenantId: Id, input: AgentBehaviour): Promise<AgentSettings> {
    return this.api.put<AgentSettings>(this.path(tenantId), input);
  }

  saveAreas(tenantId: Id, modes: Partial<Record<AgentArea, AreaMode>>): Promise<AgentSettings> {
    return this.api.put<AgentSettings>(this.path(tenantId, '/areas'), { modes });
  }

  saveFacts(tenantId: Id, facts: Readonly<Record<string, string>>): Promise<AgentSettings> {
    return this.api.put<AgentSettings>(this.path(tenantId, '/facts'), { facts });
  }

  createSheet(tenantId: Id, input: AgentSheetInput & { templateId: string | null }): Promise<AgentSheet> {
    return this.api.post<AgentSheet>(this.path(tenantId, '/documents'), input);
  }

  updateSheet(tenantId: Id, sheetId: Id, input: AgentSheetInput): Promise<AgentSheet> {
    return this.api.put<AgentSheet>(this.path(tenantId, `/documents/${encodeURIComponent(sheetId)}`), input);
  }

  removeSheet(tenantId: Id, sheetId: Id): Promise<void> {
    return this.api.delete(this.path(tenantId, `/documents/${encodeURIComponent(sheetId)}`));
  }

  private path(tenantId: Id, rest = ''): string {
    return this.api.company(tenantId, `agent${rest}`);
  }
}
