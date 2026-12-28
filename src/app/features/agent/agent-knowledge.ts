import { Component, ElementRef, computed, inject, input, output, signal } from '@angular/core';
import { toApiFailure } from '../../core/api/api-error';
import { Session } from '../../core/session';
import { Workspace } from '../../core/workspace';
import type { AgentSettings, AgentSheet, SuggestedSheet } from '../../shared/api/models';
import { Icon } from '../../shared/ui/icon';
import { type MenuOption, SelectMenu } from '../../shared/ui/select-menu';
import { Switch } from '../../shared/ui/switch';
import { Toaster } from '../../shared/ui/toaster';
import { UnsavedChanges } from '../../shared/ui/unsaved-changes';
import { AgentRemote } from './agent-remote';
import { AgentSheetDialog } from './agent-sheet.dialog';
import { profileHandle, sheetInput } from './agent-sheets.rules';
import { type AgentSource, type AgentSourceId, AgentSources } from './agent-sources';

/** «Ajustes → Agente → Lo que sabe»: the information sheets, the short facts and what comes from other sections. */
@Component({
  selector: 'app-agent-knowledge',
  imports: [AgentSheetDialog, Icon, SelectMenu, Switch],
  template: `
    <section class="card box">
      <div class="section-head">
        <div class="intro">
          <h2>Fichas de tu negocio</h2>
          <p class="lead">Una por tema. El agente responde con lo que dicen.</p>
        </div>
        <button type="button" class="btn" [disabled]="full()" (click)="open(null, null)"><app-icon name="plus" /><span>Crear ficha</span></button>
      </div>
      @if (full()) { <p class="field-hint">Llegaste al máximo de {{ settings().limits.documents }} fichas. Borra una que no uses para crear otra.</p> }
      <div class="sheets">
        @for (sheet of settings().documents; track sheet.id) {
          <div class="sheet">
            <div class="grow"><b>{{ sheet.title }}</b><small>{{ aboutOf(sheet) }}</small></div>
            <button type="button" class="link" [attr.aria-label]="'Editar ' + sheet.title" (click)="open(sheet, suggestionOf(sheet))">Editar</button>
            <app-switch [label]="'Usar ' + sheet.title" [checked]="sheet.active" [busy]="toggling() === sheet.id" (toggled)="turn(sheet, $event)" />
          </div>
        }
        @for (suggestion of missing(); track suggestion.id) {
          <div class="sheet suggested">
            <div class="grow"><b>{{ suggestion.title }}</b><small>Sugerida · sin llenar</small></div>
            <button type="button" class="btn btn--sm" [disabled]="full()" [attr.aria-label]="'Responder ' + suggestion.title" (click)="open(null, suggestion)"><span>Responder</span></button>
          </div>
        }
      </div>
    </section>

    <section class="card box">
      <h2>Datos de contacto</h2>
      @for (fact of facts(); track fact.key) {
        <div class="field">
          <label [for]="'fact-' + fact.key">{{ fact.label }}</label>
          <div class="fact">
            <input class="input" [id]="'fact-' + fact.key" [attr.maxlength]="fact.maxLength" [placeholder]="fact.placeholder" [value]="factOf(fact.key)" (input)="setFact(fact.key, value($event))" />
            @if (fact.shown === 'when_added') {
              <button type="button" class="icon-btn" [attr.aria-label]="'Quitar ' + fact.label" (click)="removeFact(fact.key)"><app-icon name="x" /></button>
            }
          </div>
        </div>
      }
      @if (addable().length) {
        <div class="field">
          <span class="label">Redes y otros contactos</span>
          <app-select-menu label="Agregar una red o un contacto" placeholder="Agregar red o contacto" [options]="addable()" (picked)="addFact($event)" />
          <p class="field-hint">El agente los da cuando un cliente los pide.</p>
        </div>
      }
      <div class="actions">
        @if (dirty()) { <button type="button" class="btn btn--ghost" [disabled]="saving()" (click)="resetFacts()"><span>Descartar</span></button> }
        <button type="button" class="btn btn--primary" [disabled]="saving() || !dirty()" [attr.aria-busy]="saving()" (click)="saveFacts()"><app-icon name="check" /><span>Guardar</span></button>
      </div>
    </section>

    <section class="card box">
      <div>
        <h2>Esto lo toma de su propia sección</h2>
        <p class="lead">No lo repitas en las fichas: se contradirían.@if (sells()) { Los precios salen de tu inventario.}</p>
      </div>
      <div class="sources">
        @for (source of sources(); track source.id) {
          <div class="source" [class.missing]="source.ready === false">
            @if (source.ready !== null) { <app-icon [name]="source.ready ? 'check' : 'alert'" /> }
            <span>{{ source.label }}</span>
            @if (source.ready === false) { <button type="button" [attr.aria-label]="'Configurar ' + source.label" (click)="configure.emit(source.id)">Configurar</button> }
          </div>
        }
      </div>
    </section>

    @if (editing(); as e) {
      <app-agent-sheet-dialog [settings]="settings()" [sheet]="e.sheet" [suggestion]="e.suggestion" (saved)="keep($event)" (removed)="drop($event)" (closed)="editing.set(null)" />
    }
  `,
  styleUrls: ['../../shared/ui/section.scss', './agent.scss'],
  styles: `
    .intro { flex: 1; min-width: 200px; }
    .sheets { border: 1px solid var(--color-border); border-radius: var(--radius-md); overflow: hidden; }
    .sheet { display: flex; align-items: center; gap: 14px; padding: 12px 14px; border-top: 1px solid var(--color-border); }
    .sheet:first-child { border-top: 0; }
    .sheet.suggested { background: var(--color-surface-muted); }
    .grow { flex: 1; min-width: 0; }
    .grow b { display: block; font-size: 14px; font-weight: 600; overflow-wrap: anywhere; }
    .grow small { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; font-size: 12.5px; line-height: 1.4; color: var(--color-text-muted); overflow-wrap: anywhere; }
    .fact { display: flex; align-items: center; gap: 6px; }
    .fact .input { flex: 1; min-width: 0; }
    .sources { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 8px; }
    .source { display: flex; align-items: center; gap: 9px; min-height: 40px; padding: 8px 12px; font-size: 13.5px; border: 1px solid var(--color-border); border-radius: var(--radius-sm); --icon-size: 16px; }
    .source app-icon { color: var(--color-success); }
    .source.missing { background: var(--color-warning-soft); }
    .source.missing, .source.missing app-icon { color: var(--color-warning-text); }
    .source button { margin-left: auto; border: 0; background: none; padding: 0; font: inherit; font-weight: 600; color: inherit; cursor: pointer; text-decoration: underline; }
  `,
})
export class AgentKnowledge {
  private readonly remote = inject(AgentRemote);
  private readonly session = inject(Session);
  private readonly toaster = inject(Toaster);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly settings = input.required<AgentSettings>();
  readonly changed = output<AgentSettings>();
  /** «Configurar»: the section the agent still has nothing to read from. */
  readonly configure = output<AgentSourceId>();

  protected readonly sells = inject(Workspace).sells;
  protected readonly sources = signal<AgentSource[]>([]);
  protected readonly editing = signal<{ sheet: AgentSheet | null; suggestion: SuggestedSheet | null } | null>(null);
  /** The sheet being turned on or off. */
  protected readonly toggling = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly edits = signal<Readonly<Record<string, string>>>({});

  /** The networks added or taken away since the last save; the rest show when they have a value. */
  private readonly opened = signal<Readonly<Record<string, boolean>>>({});
  protected readonly facts = computed(() => this.settings().facts.filter((f) => f.shown === 'always' || (this.opened()[f.key] ?? !!f.value)));
  protected readonly addable = computed<MenuOption[]>(() => this.settings().facts.filter((f) => !this.facts().includes(f)).map(({ key, label }) => ({ value: key, label })));

  protected readonly full = computed(() => this.settings().documents.length >= this.settings().limits.documents);
  protected readonly missing = computed(() => this.settings().suggested.filter((s) => !this.settings().documents.some((d) => d.templateId === s.id)));
  protected readonly dirty = computed(() => this.settings().facts.some((f) => this.factOf(f.key) !== f.value));

  constructor() {
    inject(UnsavedChanges).track(this.dirty);
    void inject(AgentSources).find().then((sources) => this.sources.set(sources));
  }

  /** What the list says of a sheet: its text, or why the agent does not use it. */
  protected aboutOf(sheet: AgentSheet): string {
    if (!sheet.active) return 'Apagada: el agente no la cuenta';
    const area = this.settings().areas.find((a) => a.id === sheet.area);
    return area?.mode === 'hands_off' ? `El agente no la usa: «${area.label}» lo atiende una persona` : sheet.body;
  }

  protected suggestionOf(sheet: AgentSheet): SuggestedSheet | null {
    return this.settings().suggested.find((s) => s.id === sheet.templateId) ?? null;
  }

  protected open(sheet: AgentSheet | null, suggestion: SuggestedSheet | null): void {
    this.editing.set({ sheet, suggestion });
  }

  protected keep(sheet: AgentSheet): void {
    this.put(sheet);
    this.editing.set(null);
    this.toaster.show('Ficha guardada');
  }

  protected drop(sheetId: string): void {
    this.setDocuments(this.settings().documents.filter((d) => d.id !== sheetId));
    this.editing.set(null);
    this.toaster.show('Ficha borrada');
  }

  protected async turn(sheet: AgentSheet, active: boolean): Promise<void> {
    const tenantId = this.session.tenant()?.id;
    if (!tenantId || this.toggling()) return;
    this.toggling.set(sheet.id);
    try {
      this.put(await this.remote.updateSheet(tenantId, sheet.id, { ...sheetInput(sheet), active }));
    } catch (error) {
      this.toaster.show(toApiFailure(error).message, 'info');
    } finally {
      this.toggling.set(null);
    }
  }

  protected factOf(key: string): string {
    return this.edits()[key] ?? this.settings().facts.find((f) => f.key === key)?.value ?? '';
  }

  protected value(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected setFact(key: string, value: string): void {
    this.edits.update((all) => ({ ...all, [key]: value }));
  }

  /** Its field appears empty and ready to type in. */
  protected addFact(key: string): void {
    this.opened.update((all) => ({ ...all, [key]: true }));
    setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>(`#fact-${key}`)?.focus());
  }

  protected removeFact(key: string): void {
    this.setFact(key, '');
    this.opened.update((all) => ({ ...all, [key]: false }));
  }

  protected resetFacts(): void {
    this.edits.set({});
    this.opened.set({});
  }

  protected async saveFacts(): Promise<void> {
    const tenantId = this.session.tenant()?.id;
    if (!tenantId || this.saving()) return;
    const handles = new Set(this.settings().facts.filter((f) => f.format === 'handle').map((f) => f.key));
    const typed = Object.fromEntries(Object.entries(this.edits()).map(([key, value]) => [key, handles.has(key) ? profileHandle(value) : value.trim()]));
    this.saving.set(true);
    try {
      this.changed.emit(await this.remote.saveFacts(tenantId, typed));
      this.resetFacts();
      this.toaster.show('Cambios guardados');
    } catch (error) {
      this.toaster.show(toApiFailure(error).message, 'info');
    } finally {
      this.saving.set(false);
    }
  }

  private put(sheet: AgentSheet): void {
    const { documents } = this.settings();
    this.setDocuments(documents.some((d) => d.id === sheet.id) ? documents.map((d) => (d.id === sheet.id ? sheet : d)) : [...documents, sheet]);
  }

  private setDocuments(documents: readonly AgentSheet[]): void {
    this.changed.emit({ ...this.settings(), documents });
  }
}
