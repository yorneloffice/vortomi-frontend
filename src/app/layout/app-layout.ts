import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CompanyData } from '../core/company-data';
import { CompanyLock } from '../core/company-lock';
import { Session } from '../core/session';
import { Workspace } from '../core/workspace';
import { TeamAlerts } from '../features/alerts/team-alerts';
import { InboxData } from '../features/inbox/inbox.data';
import { InventoryData } from '../features/inventory/inventory.data';
import { OrdersQueue } from '../features/orders/orders-queue';
import { SetupData } from '../features/setup/setup.data';
import { SubscriptionData } from '../features/subscription/subscription.data';
import { SubscriptionLock } from '../features/subscription/subscription-lock';
import { Icon } from '../shared/ui/icon';
import { Skeleton } from '../shared/ui/skeleton';
import { type NavBadge, type NavItem, TENANT_NAV, WARNING_BADGES } from './nav';
import { NoticeBar } from './notice-bar';
import { SideMenu } from './side-menu';
import { TenantSwitcher } from './tenant-switcher';
import { UsageMeter } from './usage-meter';
import { UserMenu } from './user-menu';
import { ThemeToggle } from '../shared/ui/theme-toggle';
import { BRAND } from '../core/brand';
import { BrandMark } from '../shared/ui/brand-mark';

/** An entry's name beside its icon, in screen pixels. */
interface Hint {
  text: string;
  top: number;
  left: number;
}

/** Frame of the company panel (app.<domain>): sidebar on desktop, bottom bar on phones. */
@Component({
  selector: 'app-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, NoticeBar, Skeleton, SubscriptionLock, TenantSwitcher, UsageMeter, UserMenu, ThemeToggle, BrandMark],
  templateUrl: './app-layout.html',
  styleUrl: './app-layout.scss',
})
export class AppLayout {
  protected readonly brand = BRAND;
  private readonly workspace = inject(Workspace);
  private readonly inbox = inject(InboxData);
  private readonly session = inject(Session);
  private readonly inventory = inject(InventoryData);
  private readonly orders = inject(OrdersQueue);
  private readonly setup = inject(SetupData);
  private readonly subscription = inject(SubscriptionData);
  private readonly router = inject(Router);
  private readonly lock = inject(CompanyLock);
  private readonly sideMenu = inject(SideMenu);

  /** Opening a company: its screens wait, instead of saying there is nothing yet. */
  protected readonly company = inject(CompanyData).fetching;

  /** Folded to its icons (mockup web-61); phones have the bottom bar instead. */
  protected readonly collapsed = this.sideMenu.collapsed;
  protected readonly foldLabel = computed(() => (this.collapsed() ? 'Abrir el menú' : 'Recoger el menú'));
  protected readonly hint = signal<Hint | null>(null);

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  protected readonly admin = this.session.isTenantAdmin;
  /** Suspended for not paying (documentations/18): every entry but Suscripción shows a lock. */
  protected readonly locked = computed(() => {
    const tenantId = this.session.tenant()?.id;
    return this.subscription.locked() || (!!tenantId && this.lock.isUnpaid(tenantId));
  });
  /** Suscripción stays open: it is where the company pays. */
  protected readonly lockedHere = computed(() => this.locked() && !this.isOpenWhileLocked(this.url()));

  constructor() {
    // Rings for the team from any screen of the panel.
    inject(TeamAlerts);
    // A company's admin who never did nor skipped the welcome gets it before the panel.
    effect(() => {
      if (this.setup.needsWelcome()) untracked(() => void this.router.navigateByUrl('/welcome'));
    });
  }

  /** Agents do not see admin-only entries, nor anyone sales entries in support-only mode (routes are guarded too). */
  private readonly visible = (item: NavItem) =>
    (!item.adminOnly || this.session.isTenantAdmin()) && (!item.salesOnly || this.workspace.sells());
  protected readonly groups = computed(() =>
    TENANT_NAV.map((g) => ({ ...g, items: g.items.filter(this.visible) })).filter((g) => g.items.length),
  );
  protected readonly mobileItems = computed(() => TENANT_NAV.flatMap((g) => g.items).filter((i) => i.mobile && this.visible(i)));

  /** A count, or a short text («6 d»); 0 or null shows nothing. */
  private readonly badges = computed<Record<NavBadge, number | string | null>>(() => ({
    unread: this.inbox.unreadTotal(),
    ordersToReview: this.orders.toReview(),
    rejectedTemplates: this.workspace.templates().filter((t) => t.status === 'rejected').length,
    outOfStock: this.inventory.items().filter((i) => i.status === 'out').length,
    subscription: this.subscription.badge(),
  }));

  protected retryCompany(): void {
    const tenantId = this.session.tenant()?.id;
    if (tenantId) this.session.switchTenant(tenantId);
  }

  protected toggleMenu(): void {
    this.hint.set(null);
    this.sideMenu.toggle();
  }

  /** Only folded: open, the name is already written. Placed on the screen, so the scrolling menu never cuts it. */
  protected showHint(event: Event, text: string): void {
    if (!this.collapsed()) return;
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    this.hint.set({ text, top: box.top + box.height / 2, left: box.right + 12 });
  }

  protected isOpenWhileLocked(path: string): boolean {
    return path === '/subscription' || path.startsWith('/subscription?') || path.startsWith('/subscription/');
  }

  protected warns(kind: NavBadge | undefined): boolean {
    return !!kind && WARNING_BADGES.includes(kind);
  }

  protected badge(kind: NavBadge | undefined): number | string | null {
    return kind ? this.badges()[kind] : null;
  }
}
