import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormField, form, required } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { Session } from '../../core/session';
import { Workspace } from '../../core/workspace';
import { Confirm } from '../../shared/ui/confirm';
import { Icon } from '../../shared/ui/icon';
import { PURPOSES, type TemplatePurpose, formatPrice, templateTitle } from './template-cost.rules';
import { TemplateCostsDialog } from './template-costs.dialog';
import { TemplatePreview } from './template-preview';
import { TemplatesActions } from './templates.actions';
import { MAX_BODY_LENGTH, MAX_NAME_LENGTH, type TemplateDraft, renderPreview, templateIssues, templateVariables } from './templates.rules';

interface EditorModel {
  displayName: string;
  purpose: TemplatePurpose;
  body: string;
}

/** New template (/templates/new, or ?from=<id> to fix a rejected one). */
@Component({
  selector: 'app-template-editor-page',
  imports: [FormField, RouterLink, Icon, TemplateCostsDialog, TemplatePreview],
  templateUrl: './template-editor.page.html',
  styles: `
    :host { display: flex; flex-direction: column; height: 100%; min-height: 0; }
    .back { display: inline-flex; color: var(--color-text-muted); --icon-size: 22px; }
    .layout { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 20px; align-items: start; }
    .box { padding: 20px 22px; display: flex; flex-direction: column; gap: 14px; }
    .g2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 14px; }
    .purposes { display: flex; flex-direction: column; border: 1px solid var(--color-border); border-radius: var(--radius-md); }
    .purpose { display: flex; gap: 10px; align-items: flex-start; padding: 10px 12px; cursor: pointer; }
    .purpose + .purpose { border-top: 1px solid var(--color-border); }
    .purpose input { margin-top: 3px; }
    .purpose span { display: flex; flex-direction: column; gap: 2px; font-size: 13.5px; }
    .purpose-set { border: 0; padding: 0; margin: 0; min-width: 0; }
    .note .link { margin-left: 4px; }
    .issues { display: flex; flex-direction: column; gap: 8px; }
    .count { text-align: right; }
    .preview-col { display: flex; flex-direction: column; gap: 10px; position: sticky; top: 0; }
    @media (max-width: 1200px) { .layout { grid-template-columns: 1fr; } }
  `,
})
export class TemplateEditorPage {
  private readonly workspace = inject(Workspace);
  protected readonly session = inject(Session);
  private readonly actions = inject(TemplatesActions);
  private readonly router = inject(Router);
  private readonly confirm = inject(Confirm);

  /** ?from=<templateId> copies a rejected template to fix it. */
  readonly from = input<string>();

  protected readonly purposes = PURPOSES;
  protected readonly maxLength = MAX_BODY_LENGTH;
  protected readonly maxNameLength = MAX_NAME_LENGTH;
  protected readonly marketingPrice = formatPrice('marketing');
  protected readonly showCosts = signal(false);
  /** Sending it to Meta: the button waits. */
  protected readonly sending = signal(false);
  protected readonly examples = signal<string[]>([]);

  private readonly model = signal<EditorModel>({ displayName: '', purpose: 'notice', body: '' });
  protected readonly editor = form(this.model, (path) => {
    required(path.displayName, { message: 'Ponle un nombre.' });
    required(path.body, { message: 'Escribe el texto.' });
  });

  protected readonly variables = computed(() => [...templateVariables(this.model().body)].sort((a, b) => a - b));
  protected readonly draft = computed<TemplateDraft>(() => ({ ...this.model(), language: 'es', examples: this.examples() }));
  protected readonly issues = computed(() =>
    templateIssues(
      this.draft(),
      this.workspace.templates().map(templateTitle),
    ),
  );
  protected readonly blocking = computed(() => this.issues().some((i) => i.level === 'error'));
  protected readonly preview = computed(() => renderPreview(this.model().body, this.examples()));
  protected readonly showIssues = signal(false);

  constructor() {
    effect(() => {
      const source = this.workspace.templates().find((t) => t.id === this.from());
      if (source) {
        const purpose: TemplatePurpose = source.category === 'marketing' ? 'promotion' : 'notice';
        untracked(() => this.model.set({ displayName: `${templateTitle(source)} (nueva)`.slice(0, MAX_NAME_LENGTH), purpose, body: source.body }));
      }
    });
  }

  protected setExample(n: number, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.examples.update((list) => {
      const next = [...list];
      next[n - 1] = value;
      return next;
    });
  }

  protected pickPurpose(value: TemplatePurpose): void {
    this.editor.purpose().value.set(value);
  }

  /** It goes to Meta for review and cannot be edited after: asked first. */
  protected async send(event: Event): Promise<void> {
    event.preventDefault();
    if (this.sending()) return;
    this.showIssues.set(true);
    this.editor.displayName().markAsTouched();
    this.editor.body().markAsTouched();
    if (this.blocking()) return;
    const yes = await this.confirm.ask({
      title: '¿Enviar «' + this.model().displayName.trim() + '» a revisión?',
      message: 'Meta revisa la plantilla antes de poder usarla. Una vez enviada no se edita: si hace falta un cambio, se crea una versión nueva.',
      confirmLabel: 'Enviar a revisión',
    });
    if (!yes) return;
    this.sending.set(true);
    try {
      const template = await this.actions.submit(this.draft());
      if (template) await this.router.navigate(['/templates'], { queryParams: { selected: template.id } });
    } finally {
      this.sending.set(false);
    }
  }
}
