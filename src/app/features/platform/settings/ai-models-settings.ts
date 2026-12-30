import { Component, computed, inject, signal } from '@angular/core';
import { toApiFailure } from '../../../core/api/api-error';
import { Clock } from '../../../core/clock';
import type { ApiAiModel } from '../../../shared/api/contract';
import { Confirm } from '../../../shared/ui/confirm';
import { Icon } from '../../../shared/ui/icon';
import { Skeleton } from '../../../shared/ui/skeleton';
import { Toaster } from '../../../shared/ui/toaster';
import { UnsavedChanges } from '../../../shared/ui/unsaved-changes';
import { AiModelCard } from './ai-model-card';
import { AiModelTestDialog } from './ai-model-test.dialog';
import { type ModelChoice, allOff, cardsOf, choicesOf, moved, noticeOf, sameChoices, toggled } from './ai-models.rules';
import { PlatformAiModels } from './platform-ai-models';

/**
 * Console → Ajustes → Inteligencia artificial (mockup web-66): which models answer the customers of
 * every company and in what order. Nothing changes until «Guardar cambios»; then it is in force from
 * the next message.
 */
@Component({
  selector: 'app-ai-models-settings',
  imports: [AiModelCard, AiModelTestDialog, Icon, Skeleton],
  template: `
    <p class="lead">Quién responde a los clientes de todas las empresas. Vortomi le pregunta a la primera; si falla, responde la siguiente.</p>
    @if (loadError(); as message) {
      <div class="form-alert" role="alert"><app-icon name="alert" /><span class="grow">{{ message }}</span>
        <button type="button" class="btn btn--sm" (click)="load()"><span>Reintentar</span></button></div>
    } @else if (models()) {
      @if (notice(); as text) { <p class="form-alert warn" role="status"><app-icon name="alert" /><span>{{ text }}</span></p> }
      @for (card of cards(); track card.model.name) {
        <app-ai-model-card [card]="card" [busy]="saving()" (move)="choose(move(choices(), card.model.name, $event))" (toggle)="choose(toggle(choices(), card.model.name))" (test)="testing.set(card.model)" />
      }
      <p class="form-alert info"><app-icon name="info" /><span>El cambio vale desde el siguiente mensaje. Las empresas no ven esta pantalla.</span></p>
      @if (error(); as message) { <p class="form-alert" role="alert"><app-icon name="alert" /><span>{{ message }}</span></p> }
      <footer>
        <button type="button" class="btn btn--ghost" [disabled]="!dirty() || saving()" (click)="discard()"><span>Descartar</span></button>
        <button type="button" class="btn btn--primary" [disabled]="!dirty() || saving()" [attr.aria-busy]="saving()" (click)="save()"><span>Guardar cambios</span></button>
      </footer>
    } @else {
      @for (n of [1, 2, 3]; track n) { <section class="card box"><app-skeleton kind="list" [rows]="1" /></section> }
    }
    @if (testing(); as model) { <app-ai-model-test-dialog [model]="model" (tested)="refresh()" (closed)="testing.set(null)" /> }
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: 14px; }
    .form-alert { align-items: center; }
    .grow { flex: 1; }
    .box { padding: 16px; }
    footer { display: flex; justify-content: flex-end; gap: 10px; }
    @media (max-width: 720px) { footer .btn--primary { flex: 1; } }
  `,
})
export class AiModelsSettings {
  private readonly remote = inject(PlatformAiModels);
  private readonly clock = inject(Clock);
  private readonly confirm = inject(Confirm);
  private readonly toaster = inject(Toaster);

  /** Null while it loads. */
  protected readonly models = signal<ApiAiModel[] | null>(null);
  protected readonly choices = signal<ModelChoice[]>([]);
  protected readonly testing = signal<ApiAiModel | null>(null);
  protected readonly loadError = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly saving = signal(false);

  protected readonly cards = computed(() => cardsOf(this.models() ?? [], this.choices(), this.clock.now()));
  protected readonly notice = computed(() => noticeOf(this.models() ?? []));
  protected readonly dirty = computed(() => !sameChoices(this.choices(), choicesOf(this.models() ?? [])));
  protected readonly move = moved;
  protected readonly toggle = toggled;

  constructor() {
    inject(UnsavedChanges).track(this.dirty);
    void this.load();
  }

  protected async load(): Promise<void> {
    this.loadError.set(null);
    try {
      this.show(await this.remote.read());
    } catch (error) {
      this.loadError.set(toApiFailure(error).message);
    }
  }

  /** How they are doing after a test, keeping what is being chosen. A failure here changes nothing on screen. */
  protected async refresh(): Promise<void> {
    const models = await this.remote.read().catch(() => null);
    if (!models) return;
    if (this.dirty()) this.models.set(models);
    else this.show(models);
  }

  protected choose(choices: ModelChoice[]): void {
    this.choices.set(choices);
    this.error.set(null);
  }

  protected discard(): void {
    this.choose(choicesOf(this.models() ?? []));
  }

  protected async save(): Promise<void> {
    if (this.saving() || !this.dirty()) return;
    if (allOff(this.choices())) {
      await this.confirm.ask({
        title: '¿Apagar todas las inteligencias artificiales?',
        message: 'El bot dejará de responder a los clientes de todas las empresas. Los mensajes seguirán llegando y los tendrá que contestar el equipo de cada empresa.',
        confirmLabel: 'Sí, apagar todas',
        danger: true,
        action: () => this.send('Listo: el bot no responde en ninguna empresa.'),
      });
      return;
    }
    this.saving.set(true);
    try {
      await this.send('Cambios guardados. Valen desde el siguiente mensaje.');
    } catch (error) {
      this.error.set(toApiFailure(error).message);
    } finally {
      this.saving.set(false);
    }
  }

  private async send(done: string): Promise<void> {
    this.show(await this.remote.save(this.choices()));
    this.toaster.show(done);
  }

  private show(models: ApiAiModel[]): void {
    this.models.set(models);
    this.choices.set(choicesOf(models));
  }
}
