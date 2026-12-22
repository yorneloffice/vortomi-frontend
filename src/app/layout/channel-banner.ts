import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Session } from '../core/session';
import { Workspace } from '../core/workspace';
import { Icon } from '../shared/ui/icon';
import { channelNotices } from './channel-notices';

/** Fixed notice above every panel screen: the company has no number yet, or one of them is not working. */
@Component({
  selector: 'app-channel-banner',
  imports: [Icon, RouterLink],
  template: `
    @if (withoutNumber()) {
      <div class="notice start" role="status">
        <app-icon name="phone" />
        @if (session.isTenantAdmin()) {
          <p><b>Conecta tu WhatsApp para recibir mensajes.</b> Mientras tanto puedes preparar tu panel.</p>
          <a class="btn btn--sm" routerLink="/channels-and-team"><span>Conectar</span></a>
        } @else {
          <p><b>Tu empresa todavía no conectó su WhatsApp.</b> Los mensajes llegarán cuando la administración lo conecte.</p>
        }
      </div>
    }
    @for (notice of notices(); track notice.channelId) {
      <div class="notice" role="alert">
        <app-icon name="alert" />
        <p><b>{{ notice.title }}</b> {{ notice.detail }}</p>
      </div>
    }
  `,
  styles: `
    :host { display: block; flex-shrink: 0; }
    .notice { display: flex; gap: 10px; align-items: flex-start; padding: 10px 26px; background: #fdf1ef;
      border-bottom: 1px solid #f3b9b1; color: #8a1d14; font-size: 13px; line-height: 1.45; --icon-size: 17px; }
    .notice app-icon { margin-top: 1px; flex-shrink: 0; }
    .notice.start { align-items: center; background: var(--color-primary-soft); color: var(--color-primary-text); border-bottom-color: var(--color-border); }
    .notice.start app-icon { margin-top: 0; }
    .notice.start p { flex: 1; min-width: 0; }
    @media (max-width: 760px) { .notice { padding: 10px 16px; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChannelBanner {
  private readonly workspace = inject(Workspace);
  protected readonly session = inject(Session);

  protected readonly withoutNumber = this.workspace.withoutNumber;
  protected readonly notices = computed(() => channelNotices(this.workspace.channels(), this.session.isTenantAdmin()));
}
