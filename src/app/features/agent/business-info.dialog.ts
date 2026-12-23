import { Component, computed, inject, input, output, signal } from '@angular/core';
import { BusinessTypes } from '../../core/business-types';
import { Dialog } from '../../shared/ui/dialog';
import { Icon } from '../../shared/ui/icon';
import { type MenuOption, SelectMenu } from '../../shared/ui/select-menu';
import { type AgentGap, AgentGaps } from './agent-gaps';
import type { ChoiceQuestion, InfoAnswers } from './business-info.models';
import { composeInfo, mergeInfo, visibleQuestions } from './business-info.rules';
import { questionsFor } from './business-info.templates';

/** What the template wrote, with its answers so opening it again starts from them. */
export interface BusinessInfoDraft {
  businessType: string;
  answers: InfoAnswers;
  text: string;
}

const GAP_TEXT: Record<AgentGap, { before: string; name: string; after: string }> = {
  delivery: { before: 'Todavía no configuraste el', name: 'delivery', after: 'El agente lo toma de su propia sección.' },
  hours: { before: 'Todavía no configuraste el', name: 'horario', after: 'El agente lo toma de «Empresa».' },
  payments: { before: 'Todavía no tienes', name: 'métodos de pago', after: 'El agente los toma de su propia sección.' },
};

/**
 * «Usar plantilla» (mockup web-58): short questions for the company's business type that write
 * «Lo que puede contarle a tus clientes». Nothing is saved here: the text goes to the form.
 */
@Component({
  selector: 'app-business-info-dialog',
  imports: [Dialog, Icon, SelectMenu],
  template: `
    <app-dialog title="Cuéntanos de tu negocio" [open]="true" (closed)="closed.emit()">
      <p class="lead">Responde solo lo que quieras. Lo que dejes vacío no se escribe.</p>
      <div class="field">
        <span class="label">Rubro</span>
        <app-select-menu label="Rubro" [searchable]="true" [options]="types.options()" [value]="type()" (picked)="pickedType.set($event)" />
      </div>

      @for (q of questions(); track q.id) {
        <div class="field">
          @if (q.kind === 'text') {
            <label [for]="'info-' + q.id">{{ q.label }}</label>
            <input class="input" [id]="'info-' + q.id" [attr.maxlength]="q.maxLength" [placeholder]="q.placeholder" [value]="answers()[q.id] ?? ''" (input)="answer(q.id, value($event))" />
          } @else {
            <span class="label">{{ q.label }}</span>
            @if (q.show === 'list') {
              <div class="list" role="radiogroup" [attr.aria-label]="q.label">
                @for (o of q.options; track o.value) {
                  <label class="option" [class.on]="answers()[q.id] === o.value">
                    <input type="radio" [name]="'info-' + q.id" [checked]="answers()[q.id] === o.value" (change)="answer(q.id, o.value)" />{{ o.label }}
                  </label>
                }
              </div>
              @if (answers()[q.id]) { <button type="button" class="clear" (click)="answer(q.id, '')">Quitar respuesta</button> }
            } @else {
              <app-select-menu [label]="q.label" placeholder="Elige una opción" [options]="menuOf(q)" [value]="answers()[q.id] || null" (picked)="answer(q.id, $event)" />
            }
          }
          @if (q.hint) { <p class="field-hint">{{ q.hint }}</p> }
        </div>
      }

      @for (gap of gaps(); track gap) {
        @let g = gapText[gap];
        <p class="form-alert warn"><app-icon name="alert" /><span>{{ g.before }} <b>{{ g.name }}</b>. {{ g.after }} <button type="button" class="go" (click)="configure.emit(gap)">Configurar</button></span></p>
      }

      <div class="preview" aria-live="polite">
        <b>Así quedará</b>
        @if (text()) { <p>{{ text() }}</p> } @else { <p class="none">Responde una pregunta y aquí verás el texto.</p> }
      </div>
      @if (tooLong()) { <p class="field-error" role="alert">No cabe: el texto completo pasaría de {{ max() }} letras. Borra algo del cuadro primero.</p> }

      <ng-container dialog-actions>
        <button type="button" class="btn" (click)="closed.emit()"><span>Cancelar</span></button>
        <button type="button" class="btn btn--primary" [disabled]="!text() || tooLong()" (click)="add()"><span>Agregar al texto</span></button>
      </ng-container>
    </app-dialog>
  `,
  styles: `
    .lead { font-size: 14px; color: var(--color-text-muted); }
    .list { display: flex; flex-direction: column; gap: 7px; }
    .option { display: flex; align-items: center; gap: 10px; min-height: 42px; padding: 8px 12px; font-size: 14px; cursor: pointer;
      border: 1px solid var(--color-border-strong); border-radius: var(--radius-sm); background: var(--color-surface); }
    .option:hover { border-color: var(--color-primary); }
    .option.on { border-color: var(--color-primary); box-shadow: 0 0 0 1px var(--color-primary); background: var(--color-primary-softer); }
    .clear, .go { border: 0; background: none; padding: 0; font: inherit; cursor: pointer; text-decoration: underline; }
    .clear { align-self: flex-start; font-size: 12.5px; color: var(--color-text-muted); }
    .go { font-weight: 600; color: inherit; }
    .preview { border: 1px dashed var(--color-primary); border-radius: var(--radius-md); padding: 12px 14px; background: var(--color-primary-softer); font-size: 14px; line-height: 1.5; }
    .preview b { font-size: 12.5px; color: var(--color-primary-text); }
    .preview p { overflow-wrap: anywhere; }
    .preview .none { color: var(--color-text-muted); }
  `,
})
export class BusinessInfoDialog {
  protected readonly types = inject(BusinessTypes);

  /** What the box says now: the new text must fit with it. */
  readonly current = input('');
  readonly max = input.required<number>();
  /** The company's own type, already known from the welcome. */
  readonly businessType = input('other');
  /** What the template added before on this visit, to correct it instead of repeating it. */
  readonly previous = input<BusinessInfoDraft | null>(null);
  readonly added = output<BusinessInfoDraft>();
  readonly configure = output<AgentGap>();
  readonly closed = output<void>();

  protected readonly gapText = GAP_TEXT;
  protected readonly gaps = signal<AgentGap[]>([]);
  protected readonly pickedType = signal<string | null>(null);
  protected readonly type = computed(() => this.pickedType() ?? this.previous()?.businessType ?? this.businessType());
  private readonly edits = signal<InfoAnswers>({});
  protected readonly answers = computed<InfoAnswers>(() => ({ ...this.previous()?.answers, ...this.edits() }));
  private readonly template = computed(() => questionsFor(this.type()));
  protected readonly questions = computed(() => visibleQuestions(this.template(), this.answers()));
  protected readonly text = computed(() => composeInfo(this.template(), this.answers()));
  protected readonly tooLong = computed(() => !!this.text() && mergeInfo(this.current(), this.text(), this.previous()?.text).length > this.max());

  constructor() {
    void inject(AgentGaps).find().then((gaps) => this.gaps.set(gaps));
  }

  protected value(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected answer(id: string, value: string): void {
    this.edits.update((all) => ({ ...all, [id]: value }));
  }

  /** The question's options, with a way back to «no answer» once there is one. */
  protected menuOf(question: ChoiceQuestion): MenuOption[] {
    const options = question.options.map(({ value, label }) => ({ value, label }));
    return this.answers()[question.id] ? [...options, { value: '', label: 'Quitar respuesta' }] : options;
  }

  protected add(): void {
    if (!this.text() || this.tooLong()) return;
    this.added.emit({ businessType: this.type(), answers: this.answers(), text: this.text() });
  }
}
