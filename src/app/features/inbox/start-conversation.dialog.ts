import { Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Session } from '../../core/session';
import { Workspace } from '../../core/workspace';
import type { Contact, MessageTemplate } from '../../shared/api/models';
import { Dialog } from '../../shared/ui/dialog';
import { Icon } from '../../shared/ui/icon';
import { Pill } from '../../shared/ui/pill';
import { type MenuOption, SelectMenu } from '../../shared/ui/select-menu';
import { Toaster } from '../../shared/ui/toaster';
import { ContactsData } from '../contacts/contacts.data';
import { chargedAs, formatPrice, marketingTimesUtility, templateTitle, typeOf } from '../templates/template-cost.rules';
import { TemplateCostsDialog } from '../templates/template-costs.dialog';
import { InboxData } from './inbox.data';
import { fillTemplate, normalizePhone, parameterSlots, startableChannels, usableTemplates } from './start-conversation.rules';
import { Clock } from '../../core/clock';

type Recipient = 'contact' | 'phone';

/**
 * «Iniciar conversación» (mockups web-53 and web-56): from which number, to whom, with which
 * approved template, what it costs, and the customer's consent. Fields stacked, one per row.
 */
@Component({
  selector: 'app-start-conversation-dialog',
  imports: [Dialog, Icon, Pill, RouterLink, SelectMenu, TemplateCostsDialog],
  templateUrl: './start-conversation.dialog.html',
  styleUrl: './start-conversation.dialog.scss',
})
export class StartConversationDialog {
  private readonly workspace = inject(Workspace);
  private readonly session = inject(Session);
  private readonly contacts = inject(ContactsData);
  private readonly inbox = inject(InboxData);
  private readonly router = inject(Router);
  private readonly toaster = inject(Toaster);
  private readonly clock = inject(Clock);

  /** Opened from a contact's card: the customer is already chosen. */
  readonly contact = input<Contact | null>(null);
  readonly closed = output<void>();

  protected readonly isAdmin = this.session.isTenantAdmin;
  protected readonly channels = computed(() => startableChannels(this.workspace.channels(), this.session.membership()));
  protected readonly channelId = signal<string | null>(null);
  protected readonly recipient = signal<Recipient>('contact');
  protected readonly contactId = signal<string | null>(null);
  protected readonly phone = signal('');
  protected readonly templateId = signal<string | null>(null);
  protected readonly values = signal<string[]>([]);
  protected readonly consent = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly showCosts = signal(false);
  protected readonly timesUtility = marketingTimesUtility();
  protected readonly price = formatPrice;
  protected readonly typeOf = typeOf;

  /** The chosen customer already has a conversation: it is opened instead of starting another. */
  protected readonly existing = computed(() =>
    this.recipient() === 'contact' || this.contact() ? (this.inbox.conversationByContact().get(this.contactId() ?? '') ?? null) : null,
  );
  protected readonly channel = computed(() => this.channels().find((c) => c.id === this.channelId()) ?? null);
  protected readonly channelOptions = computed<MenuOption[]>(() => this.channels().map((c) => ({ value: c.id, label: `${c.label} · ${c.displayNumber}` })));
  protected readonly contactOptions = computed<MenuOption[]>(() =>
    this.contacts
      .visible()
      .filter((c) => c.channelAccountId === this.channelId())
      .map((c) => ({ value: c.id, label: c.name || c.phone, hint: c.name ? c.phone : undefined })),
  );
  protected readonly templates = computed(() => usableTemplates(this.workspace.templates(), this.channel()));
  protected readonly templateOptions = computed<MenuOption[]>(() =>
    this.templates().map((t) => {
      const type = chargedAs(t, this.clock.now());
      return { value: t.id, label: templateTitle(t), hint: type ? `${typeOf(type).text} · ${formatPrice(type)}` : undefined };
    }),
  );
  protected readonly template = computed<MessageTemplate | null>(() => this.templates().find((t) => t.id === this.templateId()) ?? null);
  protected readonly type = computed(() => {
    const template = this.template();
    return template ? chargedAs(template, this.clock.now()) : null;
  });
  protected readonly slots = computed(() => parameterSlots(this.template()));
  protected readonly preview = computed(() => fillTemplate(this.template()?.body ?? '', this.values()));
  protected readonly phoneValid = computed(() => normalizePhone(this.phone()) !== null);
  protected readonly ready = computed(
    () =>
      !!this.channel() &&
      !!this.template() &&
      (this.recipient() === 'contact' ? !!this.contactId() : this.phoneValid()) &&
      this.slots().every((n) => !!this.values()[n - 1]?.trim()) &&
      this.consent(),
  );

  constructor() {
    // A single number, a given contact and its first name: filled in, the person only checks them.
    effect(() => {
      const given = this.contact();
      const channels = this.channels();
      untracked(() => {
        if (given) {
          this.channelId.set(given.channelAccountId);
          this.contactId.set(given.id);
        } else if (!this.channelId() && channels.length === 1) {
          this.channelId.set(channels[0]!.id);
        }
      });
    });
  }

  protected pickChannel(id: string): void {
    this.channelId.set(id);
    this.contactId.set(null);
    this.templateId.set(null);
  }

  protected pickRecipient(kind: Recipient): void {
    this.recipient.set(kind);
    this.error.set(null);
  }

  protected pickContact(id: string): void {
    this.contactId.set(id);
    this.prefillName();
  }

  protected pickTemplate(id: string): void {
    this.templateId.set(id);
    this.values.set([]);
    this.prefillName();
  }

  protected setValue(n: number, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.values.update((list) => {
      const next = [...list];
      next[n - 1] = value;
      return next;
    });
  }

  protected setPhone(event: Event): void {
    this.phone.set((event.target as HTMLInputElement).value);
  }

  protected setConsent(event: Event): void {
    this.consent.set((event.target as HTMLInputElement).checked);
  }

  protected contactName(): string {
    const contact = this.contact();
    return contact ? `${contact.name || contact.phone}${contact.name ? ' · ' + contact.phone : ''}` : '';
  }

  protected async openExisting(): Promise<void> {
    const conversation = this.existing();
    if (!conversation) return;
    await this.router.navigate(['/inbox', conversation.id]);
    this.closed.emit();
  }

  protected async send(): Promise<void> {
    const channel = this.channel();
    const template = this.template();
    if (!this.ready() || this.busy() || !channel || !template) return;
    this.busy.set(true);
    this.error.set(null);
    const to = this.recipient() === 'contact' || this.contact() ? { contactId: this.contactId()! } : { phone: this.phone() };
    const parameters = this.slots().map((n) => this.values()[n - 1]!.trim());
    const result = await this.inbox.startConversation({ channelAccountId: channel.id, to, templateId: template.id, parameters });
    this.busy.set(false);
    if ('error' in result) return this.error.set(result.error);
    if (!result.created) this.toaster.show('Ese cliente ya tiene una conversación: te la abrimos. Desde ahí puedes elegir una plantilla.', 'info');
    await this.router.navigate(['/inbox', result.conversationId]);
    this.closed.emit();
  }

  /** {{1}} is usually the customer's first name: filled when the contact has one. */
  private prefillName(): void {
    const contact = this.contacts.byId().get(this.contactId() ?? '');
    const first = contact?.name.trim().split(/\s+/)[0];
    if (!first || !this.slots().includes(1) || this.values()[0]) return;
    this.values.update((list) => [first, ...list.slice(1)]);
  }
}
