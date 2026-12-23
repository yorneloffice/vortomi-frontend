import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Session } from '../../core/session';
import { Icon } from '../../shared/ui/icon';
import { Skeleton } from '../../shared/ui/skeleton';
import { ChatPanel } from './components/chat-panel';
import { ContactPanel } from './components/contact-panel';
import { ConversationList } from './components/conversation-list';
import { ContactCard } from './contact-card';
import { InboxData } from './inbox.data';
import { applyFilters, countByView } from './inbox.filters';
import { InboxViewState } from './inbox.state';
import { StartConversationDialog } from './start-conversation.dialog';

/** Shared inbox (mockup web-1): list, conversation and customer card. */
@Component({
  selector: 'app-inbox-page',
  imports: [Icon, Skeleton, ConversationList, ChatPanel, ContactPanel, StartConversationDialog],
  templateUrl: './inbox.page.html',
  styleUrl: './inbox.page.scss',
  host: { '[class.has-selection]': '!!selected()' },
})
export class InboxPage {
  protected readonly data = inject(InboxData);
  private readonly session = inject(Session);
  protected readonly card = inject(ContactCard);

  /** From the route: /inbox/:conversationId */
  readonly conversationId = input<string>();

  protected readonly filters = inject(InboxViewState).filters;
  /** «Nueva conversación» is open. */
  protected readonly starting = signal(false);

  private readonly userId = computed(() => this.session.user()?.id ?? null);
  protected readonly list = computed(() => applyFilters(this.data.items(), this.filters(), this.userId()));
  protected readonly counts = computed(() => countByView(this.data.items(), this.userId()));
  protected readonly selected = computed(() => this.data.findItem(this.conversationId()));

  constructor() {
    effect(() => {
      this.conversationId();
      untracked(() => this.card.uncover());
    });
    // Opening a conversation loads it (server mode) and marks it as read, once the inbox is loaded.
    effect(() => {
      const id = this.conversationId();
      if (id && this.data.ready()) untracked(() => this.data.open(id));
    });
  }

  protected onSearch(event: Event): void {
    const search = (event.target as HTMLInputElement).value;
    this.filters.update((f) => ({ ...f, search }));
  }
}
