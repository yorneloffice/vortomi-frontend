import { Injectable, computed, signal } from '@angular/core';

/** What rings on this device. */
export type AlertMoment = 'needed' | 'payment' | 'any_message';

export const ALERT_MOMENTS: { value: AlertMoment; label: string }[] = [
  { value: 'needed', label: 'Haya un pago o me necesiten' },
  { value: 'payment', label: 'Solo haya un pago' },
  { value: 'any_message', label: 'Llegue cualquier mensaje' },
];

/** Minutes without an answer before it rings again; 0: never. */
export const REMINDERS: { value: string; label: string }[] = [
  { value: '5', label: 'A los 5 minutos' },
  { value: '10', label: 'A los 10 minutos' },
  { value: '15', label: 'A los 15 minutos' },
  { value: '30', label: 'A los 30 minutos' },
  { value: '0', label: 'No recordar' },
];

export interface AlertSettings {
  on: boolean;
  moment: AlertMoment;
  remindAfter: number;
}

export const DEFAULT_ALERTS: AlertSettings = { on: true, moment: 'needed', remindAfter: 10 };
const KEY = 'vortomi-alerts';

/** «Avisos» (mockup web-67): kept in this browser, since each device rings on its own. */
@Injectable({ providedIn: 'root' })
export class AlertPreferences {
  private readonly state = signal<AlertSettings>(read());
  readonly settings = this.state.asReadonly();
  readonly on = computed(() => this.state().on);

  /** What the browser lets us do: 'default' until the person answers it, null where there are no notifications. */
  readonly permission = signal<NotificationPermission | null>(typeof Notification === 'undefined' ? null : Notification.permission);

  update(change: Partial<AlertSettings>): void {
    this.state.update((s) => ({ ...s, ...change }));
    try {
      localStorage.setItem(KEY, JSON.stringify(this.state()));
    } catch {
      // Storage blocked: the choice lasts until the page is reloaded.
    }
  }

  /** Only after a click: browsers ignore it otherwise. */
  async askPermission(): Promise<void> {
    if (typeof Notification === 'undefined') return;
    this.permission.set(await Notification.requestPermission());
  }
}

/** What was kept, with the default for whatever is missing or no longer offered. */
export function parseAlerts(text: string | null): AlertSettings {
  let kept: Partial<AlertSettings> = {};
  try {
    kept = (JSON.parse(text ?? '{}') ?? {}) as Partial<AlertSettings>;
  } catch {
    // Not ours: the defaults.
  }
  return {
    on: typeof kept.on === 'boolean' ? kept.on : DEFAULT_ALERTS.on,
    moment: ALERT_MOMENTS.some((m) => m.value === kept.moment) ? kept.moment! : DEFAULT_ALERTS.moment,
    remindAfter: REMINDERS.some((r) => r.value === String(kept.remindAfter)) ? kept.remindAfter! : DEFAULT_ALERTS.remindAfter,
  };
}

function read(): AlertSettings {
  try {
    return parseAlerts(localStorage.getItem(KEY));
  } catch {
    return DEFAULT_ALERTS;
  }
}
