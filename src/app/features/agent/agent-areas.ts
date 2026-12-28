import { Component, computed, inject, input, output, signal } from '@angular/core';
import { toApiFailure } from '../../core/api/api-error';
import { Session } from '../../core/session';
import type { AgentArea, AgentSettings, AreaMode } from '../../shared/api/models';
import { Icon } from '../../shared/ui/icon';
import { Toaster } from '../../shared/ui/toaster';
import { UnsavedChanges } from '../../shared/ui/unsaved-changes';
import { AgentRemote } from './agent-remote';

const MODES: readonly { value: AreaMode; label: string }[] = [
  { value: 'answers', label: 'El agente' },
  { value: 'hands_off', label: 'Una persona' },
];

/** «Ajustes → Agente → Quién atiende»: which topics the agent answers and which go straight to the team. */
@Component({
  selector: 'app-agent-areas',
  imports: [Icon],
  template: `
    <section class="card box">
      <div>
        <h2>Quién atiende cada tema</h2>
        <p class="lead">Elige qué responde el agente y qué pasa directo a tu equipo.</p>
      </div>
      <div class="areas">
        @for (area of settings().areas; track area.id) {
          <div class="area">
            <div class="grow"><b>{{ area.label }}</b><small>{{ area.hint }}</small></div>
            <div class="segmented who" role="radiogroup" [attr.aria-label]="'Quién atiende ' + area.label">
              @for (mode of modes; track mode.value) {
                @let on = modeOf(area.id) === mode.value;
                <button type="button" role="radio" [class.on]="on" [class.person]="mode.value === 'hands_off'" [attr.aria-checked]="on" (click)="choose(area.id, mode.value)">{{ mode.label }}</button>
              }
            </div>
          </div>
        }
      </div>
      <p class="note"><app-icon name="info" />Con «Una persona», el agente le dice al cliente que en un momento lo atienden y te deja la conversación en la bandeja.</p>
      <p class="note"><app-icon name="shield" />El agente nunca confirma un pago ni da descuentos, elijas lo que elijas.</p>
      <div class="actions">
        @if (dirty()) { <button type="button" class="btn btn--ghost" [disabled]="saving()" (click)="edits.set({})"><span>Descartar</span></button> }
        <button type="button" class="btn btn--primary" [disabled]="saving() || !dirty()" [attr.aria-busy]="saving()" (click)="save()"><app-icon name="check" /><span>Guardar</span></button>
      </div>
    </section>
  `,
  styleUrls: ['../../shared/ui/section.scss', './agent.scss'],
  styles: `
    .areas { border: 1px solid var(--color-border); border-radius: var(--radius-md); }
    .area { display: flex; align-items: center; flex-wrap: wrap; gap: 10px 14px; padding: 12px 14px; border-top: 1px solid var(--color-border); }
    .area:first-child { border-top: 0; }
    .area .grow { flex: 1 1 200px; min-width: 0; }
    .area b { display: block; font-size: 14px; font-weight: 600; }
    .area small { font-size: 12.5px; color: var(--color-text-muted); }
    .who > button.on { color: var(--color-primary-text); font-weight: 600; }
    .who > button.on.person { color: var(--color-warning); }
    @media (max-width: 600px) {
      .who { width: 100%; }
      .who > button { flex: 1; justify-content: center; height: 38px; }
    }
  `,
})
export class AgentAreas {
  private readonly remote = inject(AgentRemote);
  private readonly session = inject(Session);
  private readonly toaster = inject(Toaster);

  readonly settings = input.required<AgentSettings>();
  readonly changed = output<AgentSettings>();

  protected readonly modes = MODES;
  protected readonly saving = signal(false);
  protected readonly edits = signal<Partial<Record<AgentArea, AreaMode>>>({});
  protected readonly dirty = computed(() => this.settings().areas.some((a) => this.modeOf(a.id) !== a.mode));

  constructor() {
    inject(UnsavedChanges).track(this.dirty);
  }

  protected modeOf(id: AgentArea): AreaMode {
    return this.edits()[id] ?? this.settings().areas.find((a) => a.id === id)!.mode;
  }

  protected choose(id: AgentArea, mode: AreaMode): void {
    this.edits.update((all) => ({ ...all, [id]: mode }));
  }

  protected async save(): Promise<void> {
    const tenantId = this.session.tenant()?.id;
    if (!tenantId || this.saving()) return;
    this.saving.set(true);
    try {
      this.changed.emit(await this.remote.saveAreas(tenantId, this.edits()));
      this.edits.set({});
      this.toaster.show('Cambios guardados');
    } catch (error) {
      this.toaster.show(toApiFailure(error).message, 'info');
    } finally {
      this.saving.set(false);
    }
  }
}
