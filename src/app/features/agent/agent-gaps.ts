import { Injectable, inject } from '@angular/core';
import { Session } from '../../core/session';
import { Workspace } from '../../core/workspace';
import { DeliveryRemote } from '../delivery/delivery-remote';
import { PaymentMethodsRemote } from '../payment-methods/payment-methods-remote';

/** A section the agent answers from that the company has not filled in. */
export type AgentGap = 'delivery' | 'hours' | 'payments';

/** What the agent still cannot tell a customer because its own section is empty. */
@Injectable({ providedIn: 'root' })
export class AgentGaps {
  private readonly session = inject(Session);
  private readonly workspace = inject(Workspace);
  private readonly delivery = inject(DeliveryRemote);
  private readonly payments = inject(PaymentMethodsRemote);

  /** A section that could not be read is left out: never said to be missing without knowing. */
  async find(): Promise<AgentGap[]> {
    const tenantId = this.session.tenant()?.id;
    if (!tenantId) return [];
    const settings = this.workspace.settings();
    const [noDelivery, noPayments] = await Promise.all([
      this.delivery.get(tenantId).then((d) => !d.configured, () => false),
      this.workspace.sells() ? this.payments.list(tenantId).then((list) => !list.some((m) => m.isActive), () => false) : false,
    ]);
    const gaps: AgentGap[] = [];
    if (noDelivery) gaps.push('delivery');
    if (settings && !settings.businessHours.some((day) => day.open)) gaps.push('hours');
    if (noPayments) gaps.push('payments');
    return gaps;
  }
}
