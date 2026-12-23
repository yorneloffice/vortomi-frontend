import type { Notice } from '../features/subscription/subscription.rules';
import type { IconName } from '../shared/ui/icon';

/**
 * How serious a notice is, worst first: a number that stopped working, another problem that needs
 * someone today, something to do soon, and something still to set up.
 */
export type NoticeSeverity = 'stopped' | 'danger' | 'warning' | 'info';
const SEVERITIES: readonly NoticeSeverity[] = ['stopped', 'danger', 'warning', 'info'];

export interface NoticeAction {
  label: string;
  path: string;
  queryParams?: Record<string, string>;
}

/** One entry of the line above every panel screen (mockup web-59). */
export interface PanelNotice {
  id: string;
  severity: NoticeSeverity;
  icon: IconName;
  /** What the line says when this is the only or the most serious one. */
  headline: string;
  /** Its name in the list. */
  title: string;
  detail: string;
  /** Null: nothing this person can press (an agent, or something only we can solve). */
  action: NoticeAction | null;
  /** It can be closed until tomorrow. */
  dismissable: boolean;
}

/** Worst first; the ones that weigh the same keep their order. */
export const bySeverity = (notices: readonly PanelNotice[]): PanelNotice[] =>
  [...notices].sort((a, b) => SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity));

/** The one sentence of the line, for notices already in order: several stopped numbers are counted. */
export function headlineOf(notices: readonly PanelNotice[]): string {
  const stopped = notices.filter((n) => n.severity === 'stopped').length;
  return stopped > 1 ? `${stopped} números no pueden responder` : (notices[0]?.headline ?? '');
}

/** The company has no number to work with yet. */
export function noNumberNotice(isAdmin: boolean): PanelNotice {
  const base = { id: 'no-number', severity: 'info', icon: 'phone', dismissable: false } as const;
  const say = (headline: string, detail: string, action: NoticeAction | null): PanelNotice => ({ ...base, headline, title: headline, detail, action });
  return isAdmin
    ? say('Conecta tu WhatsApp para recibir mensajes', 'Mientras tanto puedes preparar tu panel.', { label: 'Conectar', path: '/channels-and-team' })
    : say('Tu empresa todavía no conectó su WhatsApp', 'Los mensajes llegarán cuando la administración lo conecte.', null);
}

/** What the subscription says (only the company's admins read it), with the way to solve it. */
export function planNotice(notice: Notice, hasPlan: boolean): PanelNotice {
  const title = notice.title.replace(/\.$/, '');
  return {
    id: 'plan',
    severity: notice.tone === 'overdue' ? 'danger' : 'warning',
    icon: notice.tone === 'overdue' ? 'alert' : 'clock',
    headline: title,
    title,
    detail: notice.detail,
    action: hasPlan ? { label: 'Ver pago', path: '/subscription' } : { label: 'Elegir plan', path: '/subscription', queryParams: { tab: 'plans' } },
    dismissable: notice.dismissable,
  };
}
