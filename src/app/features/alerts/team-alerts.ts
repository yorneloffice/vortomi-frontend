import { Injectable, effect, inject, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { API_CONFIG } from '../../core/api/api-config';
import { Session } from '../../core/session';
import type { Id } from '../../shared/api/models';
import { Toaster } from '../../shared/ui/toaster';
import { InboxData } from '../inbox/inbox.data';
import { OrdersRemote } from '../orders/orders-remote';
import { AlertPreferences } from './alert-preferences';
import { type Alert, type AlertMemory, NO_MEMORY, alertText, look, orderToName } from './alerts.rules';
import { chime } from './chime';

/** How often it checks whether someone has been waiting too long. */
const REMINDER_CHECK_MS = 15_000;
const LINES_RETRY_MS = 4_000;

/**
 * The team's notices (mockup web-67): a sound and a browser notification when a customer sends a
 * payment or needs a person, and again when nobody answers. Follows the inbox's own reads, so it
 * asks the server nothing by itself (only what a payment is for). It rings while Vortomi is open in
 * the browser; with several tabs, only one rings.
 */
@Injectable({ providedIn: 'root' })
export class TeamAlerts {
  private readonly remote = inject(API_CONFIG).mode === 'api' ? inject(OrdersRemote) : null;
  private readonly session = inject(Session);
  private readonly inbox = inject(InboxData);
  private readonly preferences = inject(AlertPreferences);
  private readonly router = inject(Router);
  private readonly toaster = inject(Toaster);

  private memory: AlertMemory = NO_MEMORY;
  /** This tab is the one that rings for the company. */
  private leads = false;

  constructor() {
    if (!this.remote) return;
    effect((onCleanup) => {
      const tenantId = this.session.tenant()?.id;
      if (!tenantId) return;
      this.memory = NO_MEMORY;
      onCleanup(this.takeTheLead(tenantId));
      const timer = setInterval(() => this.check(tenantId), REMINDER_CHECK_MS);
      onCleanup(() => clearInterval(timer));
    });
    effect(() => {
      const tenantId = this.session.tenant()?.id;
      if (this.inbox.synced() && tenantId) untracked(() => this.check(tenantId));
    });
  }

  private check(tenantId: Id): void {
    // Another company's conversations may still be on their way right after switching.
    if (!this.inbox.synced() || this.session.tenant()?.id !== tenantId) return;
    const settings = this.preferences.settings();
    const { alerts, memory } = look(this.inbox.items(), this.memory, settings, Date.now());
    this.memory = memory;
    if (!settings.on || !this.leads) return;
    for (const alert of alerts) void this.ring(tenantId, alert);
  }

  private async ring(tenantId: Id, alert: Alert): Promise<void> {
    const { id } = alert.item.conversation;
    // They are already looking at it.
    if (document.hasFocus() && this.router.url.startsWith(`/inbox/${id}`)) return;
    const order = alert.kind === 'payment' ? await this.orderOf(tenantId, id) : null;
    if (this.session.tenant()?.id !== tenantId) return;
    const { title, body } = alertText(alert, Date.now(), order);
    void chime();
    if (this.preferences.permission() !== 'granted') return this.toaster.show(`${title}. ${body.replace(/ ?Toca para .*$/, '')}`.trim(), 'info');
    try {
      const notice = new Notification(title, { body, tag: alert.key, icon: '/favicon.ico' });
      notice.onclick = () => {
        window.focus();
        void this.router.navigate(['/inbox', id]);
        notice.close();
      };
    } catch {
      // Phones do not let a page show them by itself: said inside Vortomi.
      this.toaster.show(`${title}. ${body}`, 'info');
    }
  }

  /** The order the payment opened, given a moment to know what it is for; null when it cannot be read. */
  private async orderOf(tenantId: Id, conversationId: Id) {
    try {
      for (;;) {
        const { order, wait } = orderToName(await this.remote!.list(tenantId, { conversationId }), Date.now());
        if (!wait) return order;
        await new Promise((resolve) => setTimeout(resolve, LINES_RETRY_MS));
      }
    } catch {
      return null;
    }
  }

  /** One tab per company rings; when it closes, the next one takes over. Returns how to let go. */
  private takeTheLead(tenantId: Id): () => void {
    this.leads = false;
    if (!navigator.locks) {
      this.leads = true;
      return () => (this.leads = false);
    }
    const waiting = new AbortController();
    let release: () => void = () => undefined;
    navigator.locks
      .request(`vortomi-alerts-${tenantId}`, { signal: waiting.signal }, () => {
        this.leads = true;
        return new Promise<void>((resolve) => (release = resolve));
      })
      .catch(() => undefined);
    return () => {
      this.leads = false;
      waiting.abort();
      release();
    };
  }
}
