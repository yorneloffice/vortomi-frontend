import { Component, computed, inject, input, output, signal } from '@angular/core';
import { toApiFailure } from '../../core/api/api-error';
import { Session } from '../../core/session';
import type { AgentArea, AgentSettings, AgentSheet, SheetQuestion, SuggestedSheet } from '../../shared/api/models';
import { Confirm } from '../../shared/ui/confirm';
import { Dialog } from '../../shared/ui/dialog';
import { Icon } from '../../shared/ui/icon';
import { RadioList } from '../../shared/ui/radio-list';
import { type MenuOption, SelectMenu } from '../../shared/ui/select-menu';
import { type AgentSheetInput, AgentRemote } from './agent-remote';
import { type SheetAnswers, composeSheet, keptAnswers, sheetInput, visibleQuestions } from './agent-sheets.rules';

type Texts = Pick<AgentSheet, 'area' | 'title' | 'summary' | 'body'>;

/**
 * One information sheet (mockup web-63). A suggested one is written by answering its questions, or by
 * hand; the company's own is always written by hand. It is saved from here.
 */
@Component({
  selector: 'app-agent-sheet-dialog',
  imports: [Dialog, Icon, RadioList, SelectMenu],
  template: `
    <app-dialog [title]="heading()" [open]="true" [locked]="saving()" (closed)="closed.emit()">
      @if (asking(); as suggestion) {
        <p class="lead">Responde solo lo que quieras y nosotros escribimos la ficha.</p>
        @for (q of questions(); track q.id) {
          <div class="field">
            @if (q.kind === 'text') {
              <label [for]="'sheet-' + q.id">{{ q.label }}</label>
              <input class="input" [id]="'sheet-' + q.id" [attr.maxlength]="q.maxLength" [placeholder]="q.placeholder" [value]="answers()[q.id] ?? ''" (input)="answer(q.id, value($event))" />
            } @else {
              <span class="label">{{ q.label }}</span>
              @if (q.show === 'list') {
                <app-radio-list [label]="q.label" [options]="q.options" [value]="answers()[q.id] ?? null" (picked)="answer(q.id, $event)" />
                @if (answers()[q.id]) { <button type="button" class="clear" (click)="answer(q.id, '')">Quitar respuesta</button> }
              } @else {
                <app-select-menu [label]="q.label" placeholder="Elige una opción" [options]="menuOf(q)" [value]="answers()[q.id] || null" (picked)="answer(q.id, $event)" />
              }
            }
            @if (q.hint) { <p class="field-hint">{{ q.hint }}</p> }
          </div>
        }
        <div class="preview" aria-live="polite">
          <b>Así quedará</b>
          @if (written()) { <p>{{ written() }}</p> } @else { <p class="none">Responde una pregunta y aquí verás el texto.</p> }
        </div>
        <button type="button" class="link by-hand" (click)="writeByHand(suggestion)">Prefiero escribirla yo</button>
      } @else {
        @let t = texts();
        @if (!sheet() && !suggestion()) { <p class="lead">Para un tema que no está en las sugeridas.</p> }
        <div class="field">
          <label for="sheet-title">Tema</label>
          <input id="sheet-title" class="input" [attr.maxlength]="limits().title" placeholder="Ej.: Alquiler de mesas" [value]="t.title" (input)="edit({ title: value($event) })" />
        </div>
        <div class="field">
          <label for="sheet-summary">¿De qué habla, en una frase?</label>
          <input id="sheet-summary" class="input" [attr.maxlength]="limits().summary" placeholder="Ej.: Qué incluye el alquiler y cómo se reserva" [value]="t.summary" (input)="edit({ summary: value($event) })" />
          <p class="field-hint">Con esto el agente sabe cuándo usarla.</p>
        </div>
        <div class="field">
          <span class="label">¿A qué área pertenece?</span>
          <app-select-menu label="Área" [options]="areaOptions()" [value]="t.area" (picked)="setArea($event)" />
        </div>
        <div class="field">
          <label for="sheet-body">Lo que puede contar</label>
          <textarea id="sheet-body" class="input" rows="6" [attr.maxlength]="limits().body" [value]="t.body" (input)="edit({ body: value($event) })"></textarea>
          <p class="field-hint">{{ t.body.length }} de {{ limits().body }} letras. Cualquier cliente puede leerlo: no pongas nada privado, ni precios.</p>
        </div>
      }
      @if (error(); as message) { <p class="form-alert" role="alert"><app-icon name="alert" />{{ message }}</p> }

      <ng-container dialog-actions>
        @if (sheet(); as s) { <button type="button" class="link danger" [disabled]="saving()" (click)="remove(s)">Borrar</button> }
        <button type="button" class="btn" [disabled]="saving()" (click)="closed.emit()"><span>Cancelar</span></button>
        <button type="button" class="btn btn--primary" [disabled]="saving() || !ready()" [attr.aria-busy]="saving()" (click)="save()"><span>Guardar ficha</span></button>
      </ng-container>
    </app-dialog>
  `,
  styleUrls: ['./agent.scss'],
  styles: `
    .clear { align-self: flex-start; border: 0; background: none; padding: 0; font: inherit; font-size: 12.5px; color: var(--color-text-muted); cursor: pointer; text-decoration: underline; }
    .by-hand { align-self: flex-start; }
    .preview { border: 1px dashed var(--color-primary); border-radius: var(--radius-md); padding: 12px 14px; background: var(--color-primary-softer); font-size: 14px; line-height: 1.5; }
    .preview b { font-size: 12.5px; color: var(--color-primary-text); }
    .preview p { overflow-wrap: anywhere; }
    .preview .none { color: var(--color-text-muted); }
    .danger { margin-right: auto; color: var(--color-danger); }
  `,
})
export class AgentSheetDialog {
  private readonly remote = inject(AgentRemote);
  private readonly session = inject(Session);
  private readonly confirm = inject(Confirm);

  readonly settings = input.required<AgentSettings>();
  /** The sheet to change; null for a new one. */
  readonly sheet = input<AgentSheet | null>(null);
  /** The suggestion it fills, while our questions still exist for this business type. */
  readonly suggestion = input<SuggestedSheet | null>(null);
  readonly saved = output<AgentSheet>();
  readonly removed = output<string>();
  readonly closed = output<void>();

  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  private readonly byHand = signal(false);
  private readonly answerEdits = signal<SheetAnswers>({});
  private readonly textEdits = signal<Partial<Texts>>({});

  /** The suggestion being answered. A sheet the company wrote opens as text, never as questions that would replace it. */
  protected readonly asking = computed(() => (this.byHand() || (this.sheet() && !this.sheet()!.answers) ? null : this.suggestion()));
  protected readonly answers = computed<SheetAnswers>(() => ({ ...this.sheet()?.answers, ...this.answerEdits() }));
  protected readonly questions = computed(() => visibleQuestions(this.suggestion()?.questions ?? [], this.answers()));
  protected readonly written = computed(() => composeSheet(this.suggestion()?.questions ?? [], this.answers()));
  protected readonly texts = computed<Texts>(() => {
    const { area, title, summary, body } = this.sheet() ?? { area: 'information' as const, title: '', summary: '', body: '', ...this.suggestion() };
    return { area, title, summary, body, ...this.textEdits() };
  });
  protected readonly limits = computed(() => this.settings().limits);
  protected readonly areaOptions = computed<MenuOption[]>(() => this.settings().areas.map(({ id, label }) => ({ value: id, label })));
  protected readonly heading = computed(() => (this.asking() || this.sheet() ? (this.sheet()?.title ?? this.suggestion()!.title) : 'Crear ficha'));
  protected readonly ready = computed(() => {
    if (this.asking()) return !!this.written();
    const { title, summary, body } = this.texts();
    return [title, summary, body].every((text) => !!text.trim());
  });

  protected value(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected answer(id: string, value: string): void {
    this.answerEdits.update((all) => ({ ...all, [id]: value }));
  }

  protected edit(change: Partial<Texts>): void {
    this.textEdits.update((all) => ({ ...all, ...change }));
  }

  protected setArea(area: string): void {
    this.edit({ area: area as AgentArea });
  }

  /** The question's options, with a way back to «no answer» once there is one. */
  protected menuOf(question: Extract<SheetQuestion, { kind: 'choice' }>): MenuOption[] {
    const options = question.options.map(({ value, label }) => ({ value, label }));
    return this.answers()[question.id] ? [...options, { value: '', label: 'Quitar respuesta' }] : options;
  }

  /** What the answers wrote so far is the start of the text. */
  protected writeByHand({ title, summary, area }: SuggestedSheet): void {
    const base = this.sheet() ?? { title, summary, area };
    this.edit({ title: base.title, summary: base.summary, area: base.area, body: this.written() });
    this.byHand.set(true);
  }

  protected async save(): Promise<void> {
    const tenantId = this.session.tenant()?.id;
    if (!tenantId || this.saving() || !this.ready()) return;
    const sheet = this.sheet();
    const asking = this.asking();
    const content = asking ? { body: this.written(), answers: keptAnswers(asking.questions, this.answers()) } : { answers: null };
    const change: AgentSheetInput = { active: sheet?.active ?? true, ...this.texts(), ...content };
    this.saving.set(true);
    this.error.set(null);
    try {
      this.saved.emit(
        sheet ? await this.remote.updateSheet(tenantId, sheet.id, { ...sheetInput(sheet), ...change }) : await this.remote.createSheet(tenantId, { ...change, templateId: this.suggestion()?.id ?? null }),
      );
    } catch (error) {
      this.error.set(toApiFailure(error).message);
    } finally {
      this.saving.set(false);
    }
  }

  protected async remove(sheet: AgentSheet): Promise<void> {
    const tenantId = this.session.tenant()?.id;
    if (!tenantId) return;
    const done = await this.confirm.ask({
      title: `¿Borrar «${sheet.title}»?`,
      message: 'El agente deja de contar esto y el texto no se puede recuperar. Si solo quieres que no lo cuente por ahora, apágala.',
      confirmLabel: 'Borrar ficha',
      danger: true,
      action: () => this.remote.removeSheet(tenantId, sheet.id),
    });
    if (done) this.removed.emit(sheet.id);
  }
}
