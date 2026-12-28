import { Component, computed, inject, input, output, signal } from '@angular/core';
import { toApiFailure } from '../../core/api/api-error';
import { Session } from '../../core/session';
import type { AgentSchedule, AgentSettings, AgentTone } from '../../shared/api/models';
import { Icon } from '../../shared/ui/icon';
import { OptionCards } from '../../shared/ui/option-cards';
import { RadioList } from '../../shared/ui/radio-list';
import { SelectMenu } from '../../shared/ui/select-menu';
import { Toaster } from '../../shared/ui/toaster';
import { UnsavedChanges } from '../../shared/ui/unsaved-changes';
import { type AgentBehaviour, AgentRemote } from './agent-remote';
import { PAUSE_OPTIONS, SCHEDULE_OPTIONS, TONE_OPTIONS } from './agent.models';

/** The settings a form of this tab changes; turning the agent on is the page's header. */
type Draft = Required<Omit<AgentBehaviour, 'enabled'>>;

/** «Ajustes → Agente → Cómo responde»: its name, its tone and when it answers. */
@Component({
  selector: 'app-agent-behaviour',
  imports: [Icon, OptionCards, RadioList, SelectMenu],
  template: `
    @let d = draft();
    <section class="card box">
      <div class="field">
        <label for="agent-name">Nombre del agente</label>
        <input id="agent-name" class="input" maxlength="40" [value]="d.assistantName" (input)="patch({ assistantName: value($event) })" />
        <p class="field-hint">Saluda con «¡Hola! Qué gusto saludarte, te comunicas con {{ companyName() }}».</p>
      </div>
      @for (rule of settings().rules; track rule.id) {
        <div class="field">
          <span class="label">{{ rule.label }}</span>
          <app-radio-list [label]="rule.label" [options]="rule.options" [value]="d.ruleChoices[rule.id] ?? null" (picked)="choose(rule.id, $event)" />
          @if (rule.hint) { <p class="field-hint">{{ rule.hint }}</p> }
        </div>
      }
      <div class="field">
        <span class="label">Tono</span>
        <app-option-cards label="Tono" [options]="tones" [value]="d.tone" (picked)="setTone($event)" />
      </div>
      <div class="field">
        <span class="label">Cuándo responde</span>
        <app-option-cards label="Cuándo responde" [options]="schedules" [value]="d.schedule" (picked)="setSchedule($event)" />
      </div>
      <div class="field">
        <span class="label">Si alguien de tu empresa responde, el agente espera</span>
        <app-select-menu label="Cuánto espera el agente" [options]="pauses" [value]="'' + d.humanPauseMinutes" (picked)="setPause($event)" />
        @if (d.humanPauseMinutes === 0) {
          <p class="field-hint">Aunque alguien de tu equipo le escriba al cliente, el agente contesta su siguiente mensaje. Si quieres atenderlo tú, asígnate la conversación.</p>
        } @else {
          <p class="field-hint">Deja de responder en esa conversación y vuelve solo cuando pasa este tiempo sin que nadie escriba, o antes si pulsas «Devolver al agente».</p>
        }
      </div>
      <div class="actions">
        @if (dirty()) { <button type="button" class="btn btn--ghost" [disabled]="saving()" (click)="edits.set({})"><span>Descartar</span></button> }
        <button type="button" class="btn btn--primary" [disabled]="saving() || !dirty()" [attr.aria-busy]="saving()" (click)="save()"><app-icon name="check" /><span>Guardar</span></button>
      </div>
    </section>
  `,
  styleUrls: ['../../shared/ui/section.scss'],
  styles: `.box { gap: 20px; }`,
})
export class AgentBehaviourForm {
  private readonly remote = inject(AgentRemote);
  private readonly session = inject(Session);
  private readonly toaster = inject(Toaster);

  readonly settings = input.required<AgentSettings>();
  readonly changed = output<AgentSettings>();

  protected readonly tones = TONE_OPTIONS;
  protected readonly schedules = SCHEDULE_OPTIONS;
  protected readonly pauses = PAUSE_OPTIONS;
  protected readonly companyName = computed(() => this.session.tenant()?.name ?? 'tu empresa');
  protected readonly saving = signal(false);

  /** Only what was touched: the rest follows what is saved. */
  protected readonly edits = signal<Partial<Draft>>({});
  private readonly current = computed<Draft>(() => {
    const { assistantName, tone, schedule, humanPauseMinutes, rules } = this.settings();
    return { assistantName, tone, schedule, humanPauseMinutes, ruleChoices: Object.fromEntries(rules.map((r) => [r.id, r.choice])) };
  });
  protected readonly draft = computed<Draft>(() => ({ ...this.current(), ...this.edits() }));
  protected readonly dirty = computed(() => JSON.stringify(this.draft()) !== JSON.stringify(this.current()));

  constructor() {
    inject(UnsavedChanges).track(this.dirty);
  }

  protected value(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected patch(change: Partial<Draft>): void {
    this.edits.update((all) => ({ ...all, ...change }));
  }

  protected choose(ruleId: string, choice: string): void {
    this.patch({ ruleChoices: { ...this.draft().ruleChoices, [ruleId]: choice } });
  }

  protected setTone(value: string): void {
    this.patch({ tone: value as AgentTone });
  }

  protected setSchedule(value: string): void {
    this.patch({ schedule: value as AgentSchedule });
  }

  protected setPause(value: string): void {
    this.patch({ humanPauseMinutes: Number(value) });
  }

  protected async save(): Promise<void> {
    const tenantId = this.session.tenant()?.id;
    const draft = this.draft();
    if (!tenantId || this.saving()) return;
    if (!draft.assistantName.trim()) return this.toaster.show('Escribe el nombre del agente.', 'info');
    this.saving.set(true);
    try {
      this.changed.emit(await this.remote.saveBehaviour(tenantId, { ...draft, enabled: this.settings().enabled, assistantName: draft.assistantName.trim() }));
      this.edits.set({});
      this.toaster.show('Cambios guardados');
    } catch (error) {
      this.toaster.show(toApiFailure(error).message, 'info');
    } finally {
      this.saving.set(false);
    }
  }
}
