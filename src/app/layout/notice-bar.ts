import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Session } from '../core/session';
import { readStored, writeStored } from '../core/storage';
import { Workspace } from '../core/workspace';
import { SubscriptionData } from '../features/subscription/subscription.data';
import { Icon } from '../shared/ui/icon';
import { channelNotices } from './channel-notices';
import { type PanelNotice, bySeverity, headlineOf, noNumberNotice, planNotice } from './panel-notices';

/** The day the plan's notice was closed: it comes back the next day. */
const DISMISSED_KEY = 'vortomi-subscription-banner';

/**
 * Everything the panel has to warn about, in one line above every screen (mockup web-59): the most
 * serious thing, and the rest one press away (a box on desktop, a sheet from below on phones). A
 * single notice brings its button to the line. The list is a native <dialog>: focus, Escape and the
 * inert background come from the browser.
 */
@Component({
  selector: 'app-notice-bar',
  imports: [Icon, RouterLink],
  template: `
    @if (notices()[0]; as top) {
      @let only = notices().length === 1;
      <div class="line {{ tone(top) }}" role="status">
        <button type="button" class="say" aria-haspopup="dialog" (click)="open()">
          <app-icon [name]="tone(top) === 'danger' ? 'alert' : top.icon" />
          <b>{{ headline() }}</b>
          @if (only) { <span class="more">{{ top.detail }}</span> }
        </button>
        @if (only && top.action; as action) {
          <a class="btn btn--sm" [routerLink]="action.path" [queryParams]="action.queryParams"><span>{{ action.label }}</span></a>
        } @else {
          <button type="button" class="see" aria-haspopup="dialog" (click)="open()">
            @if (only) { Ver } @else { Ver {{ notices().length }}<span class="wide">&nbsp;avisos</span> }
            <app-icon name="down" />
          </button>
        }
        @if (only && top.dismissable) {
          <button type="button" class="icon-btn" aria-label="Cerrar el aviso hasta mañana" (click)="dismiss()"><app-icon name="x" /></button>
        }
      </div>
      <dialog #list aria-labelledby="notices-title" (click)="onBackdrop($event)">
        <div class="box">
          <header>
            <h2 id="notices-title">Avisos</h2>
            <button type="button" class="icon-btn" aria-label="Cerrar" (click)="close()"><app-icon name="x" /></button>
          </header>
          <ul>
            @for (n of notices(); track n.id) {
              <li>
                <span class="mark {{ tone(n) }}"><app-icon [name]="n.icon" /></span>
                <div class="text"><b>{{ n.title }}</b><p>{{ n.detail }}</p></div>
                @if (n.action; as action) {
                  <a class="btn btn--sm" [class.btn--primary]="tone(n) === 'danger'" [routerLink]="action.path" [queryParams]="action.queryParams" (click)="close()"><span>{{ action.label }}</span></a>
                }
              </li>
            }
          </ul>
        </div>
      </dialog>
    }
  `,
  styles: `
    :host { display: block; flex-shrink: 0; }
    .danger { background: var(--color-danger-soft); color: var(--color-danger-text); --edge: var(--color-danger); }
    .warning { background: var(--color-warning-soft); color: var(--color-warning-text); --edge: var(--color-warning); }
    .info { background: var(--color-primary-soft); color: var(--color-primary-text); --edge: var(--color-primary); }
    .line { display: flex; align-items: center; gap: 8px; height: 42px; padding: 0 12px 0 26px; font-size: 13.5px;
      border-bottom: 1px solid color-mix(in srgb, var(--edge) 30%, transparent); }
    .line button { font: inherit; color: inherit; border: 0; cursor: pointer; }
    .say { flex: 1; min-width: 0; height: 100%; display: flex; align-items: center; gap: 10px; padding: 0; background: none; text-align: left; --icon-size: 17px; }
    .say b, .say .more { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .say b { flex: 0 1 auto; font-weight: 600; }
    .say .more { flex: 1 1 0; min-width: 0; }
    .see { display: inline-flex; align-items: center; height: 30px; padding: 0 10px; border-radius: var(--radius-sm); font-weight: 600; white-space: nowrap;
      background: color-mix(in srgb, currentColor 12%, transparent); --icon-size: 15px; }
    .see app-icon { margin-left: 5px; }
    .btn { flex: none; }
    .line .icon-btn { background: none; }

    dialog { margin: 48px 12px auto auto; padding: 0; width: min(460px, calc(100vw - 24px)); max-height: calc(100dvh - 72px); overflow-y: auto;
      border: 1px solid var(--color-border); border-radius: var(--radius-lg); background: var(--color-surface); color: var(--color-text); box-shadow: var(--shadow-pop); }
    dialog::backdrop { background: transparent; }
    .box { padding: 12px 16px 6px; }
    header { display: flex; align-items: center; justify-content: space-between; }
    h2 { font-size: 15.5px; font-weight: 600; }
    ul { list-style: none; margin: 0; padding: 0; }
    li { display: flex; align-items: center; gap: 12px; padding: 12px 0; border-top: 1px solid var(--color-border); }
    li:first-child { border-top: 0; }
    .mark { width: 34px; height: 34px; flex: none; display: grid; place-items: center; border-radius: 9px; --icon-size: 18px; }
    .text { flex: 1; min-width: 0; }
    .text b { font-size: 14px; font-weight: 600; overflow-wrap: anywhere; }
    .text p { font-size: 13px; line-height: 1.4; color: var(--color-text-muted); }

    @media (max-width: 760px) {
      .line { padding: 0 10px 0 16px; font-size: 13px; }
      .say .more, .wide { display: none; }
      dialog { margin: auto 0 0; width: 100%; max-width: 100%; max-height: 80dvh; border-width: 1px 0 0; border-radius: 18px 18px 0 0; }
      dialog::backdrop { background: var(--color-backdrop); }
      dialog[open] { animation: rise 0.18s ease-out; }
      .box { padding: 14px 18px calc(12px + env(safe-area-inset-bottom)); }
      li { flex-wrap: wrap; }
      .text { flex-basis: calc(100% - 46px); }
      li .btn { width: 100%; min-height: 40px; justify-content: center; }
    }
    @keyframes rise { from { transform: translateY(24px); opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { dialog[open] { animation: none; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NoticeBar {
  private readonly session = inject(Session);
  private readonly workspace = inject(Workspace);
  private readonly subscription = inject(SubscriptionData);
  private readonly list = viewChild<ElementRef<HTMLDialogElement>>('list');
  private readonly dismissedOn = signal(readStored<string>(DISMISSED_KEY));

  protected readonly notices = computed<PanelNotice[]>(() => {
    const isAdmin = this.session.isTenantAdmin();
    const plan = this.subscription.notice();
    const planHidden = !plan || (plan.dismissable && this.dismissedOn() === this.subscription.today());
    return bySeverity([
      ...channelNotices(this.workspace.channels(), isAdmin),
      ...(planHidden ? [] : [planNotice(plan, !!this.subscription.subscription())]),
      ...(this.workspace.withoutNumber() ? [noNumberNotice(isAdmin)] : []),
    ]);
  });
  protected readonly headline = computed(() => headlineOf(this.notices()));

  protected tone({ severity }: PanelNotice): 'danger' | 'warning' | 'info' {
    return severity === 'stopped' ? 'danger' : severity;
  }

  protected open(): void {
    this.list()?.nativeElement.showModal();
  }

  protected close(): void {
    this.list()?.nativeElement.close();
  }

  /** The dialog has no padding of its own: a click on it, and not inside, fell outside the box. */
  protected onBackdrop(event: MouseEvent): void {
    if (event.target === this.list()?.nativeElement) this.close();
  }

  protected dismiss(): void {
    writeStored(DISMISSED_KEY, this.subscription.today());
    this.dismissedOn.set(this.subscription.today());
  }
}
