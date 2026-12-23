// Notices the company panel shows about its own numbers (decision 13 Oct: never only in our console).
import type { ChannelAccount } from '../shared/api/models';
import type { NoticeAction, NoticeSeverity, PanelNotice } from './panel-notices';

/** The connection with Meta ends this close: warned on every screen too (the number's card says it earlier). */
const EXPIRY_NOTICE_DAYS = 7;
const DAY_MS = 24 * 3_600_000;

const TELL_ADMIN = 'Avísale a la administración de tu empresa.';
const NOTHING_ARRIVES = 'No llegan mensajes y el agente no responde.';
const RECONNECT: NoticeAction = { label: 'Reconectar', path: '/channels-and-team' };
const SEE_NUMBER: NoticeAction = { label: 'Ver número', path: '/channels-and-team' };
const SEE_TEMPLATES: NoticeAction = { label: 'Ver plantillas', path: '/templates' };

/** What is wrong with one number: the line's sentence, the cause, and what an admin can do. */
interface Problem {
  severity: NoticeSeverity;
  headline: string;
  cause: string;
  /** Said to admins after the cause, when the button is not enough. */
  advice?: string;
  action: NoticeAction;
}

/**
 * A disconnected number receives nothing, and a restricted one can barely send: both stop the
 * company's work, so the panel says so on every screen, with why (Meta's account_update) and who
 * can fix it. A connection about to expire is said too, before it stops.
 */
export function channelNotices(channels: readonly ChannelAccount[], isAdmin: boolean, now: Date = new Date()): PanelNotice[] {
  return channels.flatMap((channel): PanelNotice[] => {
    const problem = problemOf(channel, now);
    if (!problem) return [];
    const { severity, headline, cause, advice, action } = problem;
    return [
      {
        id: channel.id,
        severity,
        icon: 'phone',
        headline,
        title: `${channel.label} · ${channel.displayNumber}`,
        detail: [cause, isAdmin ? advice : TELL_ADMIN].filter(Boolean).join(' '),
        action: isAdmin ? action : null,
        dismissable: false,
      },
    ];
  });
}

function problemOf(channel: ChannelAccount, now: Date): Problem | null {
  // Taken out by the company itself: nothing to warn about (its card says so).
  if (channel.statusReason === 'removed') return null;
  if (channel.status === 'disconnected') return disconnected(channel);
  if (channel.status === 'restricted') return restricted(channel);
  return channel.accessExpiresAt ? expiry(channel.label, new Date(channel.accessExpiresAt), now) : null;
}

function disconnected({ label, statusReason }: ChannelAccount): Problem {
  const stopped = (cause: string): Problem => ({ severity: 'stopped', headline: `${label} no recibe mensajes`, cause: `${cause} ${NOTHING_ARRIVES}`, action: RECONNECT });
  switch (statusReason) {
    case 'owner_disconnected':
      return stopped('Se desconectó de Vortomi desde el teléfono.');
    case 'number_changed':
      return stopped('Se registró de nuevo o cambió de teléfono.');
    case 'inactive':
      return stopped('WhatsApp Business no se abrió en el teléfono por varios días.');
    // Reconnecting does not fix these two.
    case 'banned':
      return {
        severity: 'stopped',
        headline: `Meta bloqueó ${label}`,
        cause: 'Meta lo bloqueó: no puede enviar ni recibir mensajes.',
        advice: 'Revisa el aviso que te envió Meta y escríbenos.',
        action: SEE_NUMBER,
      };
    case 'account_deleted':
      return { ...stopped('Se eliminó su cuenta de WhatsApp.'), advice: 'Escríbenos y lo revisamos contigo.', action: SEE_NUMBER };
    default:
      return stopped('Se perdió el acceso a su cuenta de WhatsApp.');
  }
}

function restricted({ label, statusReason }: ChannelAccount): Problem {
  return statusReason === 'ban_scheduled'
    ? {
        severity: 'danger',
        headline: `Meta va a bloquear ${label}`,
        cause: 'Recibió muchas quejas o reportes.',
        advice: 'Revisa cuanto antes el aviso que te envió Meta y escríbenos.',
        action: SEE_NUMBER,
      }
    : {
        severity: 'danger',
        headline: `Meta restringió ${label}`,
        cause: 'Por quejas de clientes no puede escribir primero. Sí puede responder a quien le escriba.',
        advice: 'Revisa tus plantillas de marketing.',
        action: SEE_TEMPLATES,
      };
}

function expiry(label: string, expiresAt: Date, now: Date): Problem | null {
  const days = Math.ceil((expiresAt.getTime() - now.getTime()) / DAY_MS);
  if (days <= 0) return { severity: 'stopped', headline: `${label} no puede responder`, cause: 'Venció su conexión con Meta. El agente no responde.', action: RECONNECT };
  if (days > EXPIRY_NOTICE_DAYS) return null;
  const left = `${days} ${days === 1 ? 'día' : 'días'}`;
  return { severity: 'warning', headline: `La conexión de ${label} vence en ${left}`, cause: `Su conexión con Meta vence en ${left}. Después el agente no podrá responder.`, action: RECONNECT };
}
