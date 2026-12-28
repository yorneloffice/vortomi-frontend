import { Component, inject, output, signal } from '@angular/core';
import { API_CONFIG } from '../../core/api/api-config';
import { toApiFailure } from '../../core/api/api-error';
import { Session } from '../../core/session';
import type { AgentSettings } from '../../shared/api/models';
import { Confirm } from '../../shared/ui/confirm';
import { Icon } from '../../shared/ui/icon';
import { Skeleton } from '../../shared/ui/skeleton';
import { Switch } from '../../shared/ui/switch';
import { Toaster } from '../../shared/ui/toaster';
import { UnsavedChanges } from '../../shared/ui/unsaved-changes';
import { AgentAreas } from './agent-areas';
import { AgentBehaviourForm } from './agent-behaviour';
import { AgentKnowledge } from './agent-knowledge';
import { AgentRemote } from './agent-remote';
import type { AgentSourceId } from './agent-sources';

type Part = 'behaviour' | 'knowledge' | 'areas';

/**
 * «Ajustes → Agente» (mockup web-63): the agent's switch and its three parts, one at a time: how it
 * answers, what it knows and who attends each topic. Server only: the prototype has no model.
 */
@Component({
  selector: 'app-agent-settings',
  imports: [AgentAreas, AgentBehaviourForm, AgentKnowledge, Icon, Skeleton, Switch],
  template: `
    @if (!remote) {
      <section class="card box"><p class="empty-state"><app-icon name="sparkles" />El agente necesita el servidor: en el prototipo no hay un modelo que responda.</p></section>
    } @else if (settings(); as s) {
      <section class="card box head">
        <span class="badge" [class.on]="s.enabled"><app-icon name="sparkles" /></span>
        <div class="grow">
          <h2>{{ s.enabled ? 'Agente encendido' : 'Agente apagado' }}</h2>
          <p class="lead">{{ s.enabled ? 'Responde solo a tus clientes' : 'Tu equipo atiende todo' }} · {{ s.usage.replies }} de {{ s.usage.cap }} respuestas este mes</p>
        </div>
        <app-switch label="Encender el agente" [checked]="s.enabled" (toggled)="turn(s, $event)" />
      </section>
      @if (!s.modelReady) {
        <p class="form-alert warn model-warn"><app-icon name="alert" />El agente no está disponible en este momento: aunque lo enciendas, no responderá.</p>
      }
      <div class="segmented parts" role="tablist" aria-label="Partes del agente">
        @for (p of parts; track p.id) {
          <button type="button" role="tab" [class.on]="part() === p.id" [attr.aria-selected]="part() === p.id" (click)="show(p.id)"><span class="wide">{{ p.label }}</span><span class="narrow">{{ p.short }}</span></button>
        }
      </div>
      @switch (part()) {
        @case ('behaviour') { <app-agent-behaviour [settings]="s" (changed)="settings.set($event)" /> }
        @case ('knowledge') { <app-agent-knowledge [settings]="s" (changed)="settings.set($event)" (configure)="configure.emit($event)" /> }
        @case ('areas') { <app-agent-areas [settings]="s" (changed)="settings.set($event)" /> }
      }
    } @else if (loadError(); as error) {
      <section class="card box">
        <p class="form-alert" role="alert"><app-icon name="alert" />{{ error }}</p>
        <button type="button" class="btn retry" (click)="retry()"><span>Reintentar</span></button>
      </section>
    } @else {
      <section class="card box"><app-skeleton kind="form" [rows]="4" /></section>
    }
  `,
  styleUrls: ['../../shared/ui/section.scss', './agent.scss'],
  styles: `
    :host { max-width: 860px; }
    .head { flex-direction: row; align-items: center; gap: 14px; }
    .grow { flex: 1; min-width: 0; }
    .head h2 { font-size: 16px; font-weight: 600; }
    .badge { width: 44px; height: 44px; border-radius: 10px; flex-shrink: 0; display: flex; align-items: center; justify-content: center;
      background: var(--color-surface-hover); color: var(--color-text-muted); --icon-size: 22px; }
    .badge.on { background: var(--color-primary); color: var(--color-on-primary); }
    .model-warn { margin: -4px 0 16px; }
    .retry { align-self: flex-start; }
    .parts { display: flex; margin-bottom: 16px; }
    .parts > button { flex: 1; justify-content: center; height: 38px; font-size: 14px; }
    .parts > button.on { color: var(--color-primary-text); font-weight: 600; }
    .narrow { display: none; }
    @media (max-width: 480px) {
      .wide { display: none; }
      .narrow { display: inline; }
    }
  `,
})
export class AgentSettingsPage {
  protected readonly remote = inject(API_CONFIG).mode === 'api' ? inject(AgentRemote) : null;
  private readonly session = inject(Session);
  private readonly toaster = inject(Toaster);
  private readonly confirm = inject(Confirm);
  private readonly unsaved = inject(UnsavedChanges);

  /** «Configurar»: another section of the company the agent reads from. */
  readonly configure = output<AgentSourceId>();

  protected readonly parts: readonly { id: Part; label: string; short: string }[] = [
    { id: 'behaviour', label: 'Cómo responde', short: 'Responde' },
    { id: 'knowledge', label: 'Lo que sabe', short: 'Sabe' },
    { id: 'areas', label: 'Quién atiende', short: 'Atiende' },
  ];
  protected readonly part = signal<Part>('behaviour');
  protected readonly settings = signal<AgentSettings | null>(null);
  /** The settings could not be read: said with a retry instead of loading forever. */
  protected readonly loadError = signal<string | null>(null);

  constructor() {
    void this.load();
  }

  /** Changing part closes its form: ask first if it has unsaved changes. */
  protected async show(part: Part): Promise<void> {
    if (part !== this.part() && (await this.unsaved.mayLeave())) this.part.set(part);
  }

  /** Turning it on or off changes who answers the customers: asked first, and saved inside the dialog. */
  protected async turn({ assistantName, tone, schedule, humanPauseMinutes }: AgentSettings, enabled: boolean): Promise<void> {
    const tenantId = this.session.tenant()?.id;
    const remote = this.remote;
    if (!tenantId || !remote) return;
    const action = async () => this.settings.set(await remote.saveBehaviour(tenantId, { enabled, assistantName, tone, schedule, humanPauseMinutes }));
    const done = await this.confirm.ask(
      enabled
        ? { title: '¿Encender el agente?', message: 'Desde ahora responde solo a tus clientes con lo que configuraste aquí, sin que intervenga nadie del equipo.', confirmLabel: 'Encender', action }
        : { title: '¿Apagar el agente?', message: 'Nadie responderá automáticamente: tu equipo atenderá todas las conversaciones.', confirmLabel: 'Apagar', danger: true, action },
    );
    if (done) this.toaster.show(enabled ? 'Agente encendido: ya responde a tus clientes' : 'Agente apagado');
  }

  protected retry(): void {
    this.loadError.set(null);
    void this.load();
  }

  private async load(): Promise<void> {
    const tenantId = this.session.tenant()?.id;
    if (!this.remote || !tenantId) return;
    try {
      this.settings.set(await this.remote.get(tenantId));
    } catch (error) {
      this.loadError.set(toApiFailure(error).message);
    }
  }
}
