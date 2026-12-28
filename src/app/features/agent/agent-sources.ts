import { Injectable, inject } from '@angular/core';
import { Session } from '../../core/session';
import { Workspace } from '../../core/workspace';
import { DeliveryRemote } from '../delivery/delivery-remote';
import { PaymentMethodsRemote } from '../payment-methods/payment-methods-remote';

/** A section of its own the agent answers from. */
export type AgentSourceId = 'hours' | 'delivery' | 'payments';

export interface AgentSource {
  id: AgentSourceId;
  label: string;
  /** Null when it could not be read: never said to be missing, nor ready, without knowing. */
  ready: boolean | null;
}

/** What the agent takes from other sections, and which of them are still empty. */
@Injectable({ providedIn: 'root' })
export class AgentSources {
  private readonly session = inject(Session);
  private readonly workspace = inject(Workspace);
  private readonly delivery = inject(DeliveryRemote);
  private readonly payments = inject(PaymentMethodsRemote);

  async find(): Promise<AgentSource[]> {
    const tenantId = this.session.tenant()?.id;
    if (!tenantId) return [];
    const settings = this.workspace.settings();
    const sells = this.workspace.sells();
    const [delivery, payments] = await Promise.all([
      this.delivery.get(tenantId).then((d) => d.configured, () => null),
      sells ? this.payments.list(tenantId).then((list) => list.some((m) => m.isActive), () => null) : null,
    ]);
    return [
      { id: 'hours', label: 'Horario', ready: settings ? settings.businessHours.some((day) => day.open) : null },
      { id: 'delivery', label: 'Delivery', ready: delivery },
      ...(sells ? [{ id: 'payments' as const, label: 'Métodos de pago', ready: payments }] : []),
    ];
  }
}
