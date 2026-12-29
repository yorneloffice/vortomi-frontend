import { Component, type OnInit, inject, input, output, signal } from '@angular/core';
import { toApiFailure } from '../../../core/api/api-error';
import type { ApiAiModel, ApiAiModelTest } from '../../../shared/api/contract';
import { Dialog } from '../../../shared/ui/dialog';
import { Icon } from '../../../shared/ui/icon';
import { failureText, secondsText } from './ai-models.rules';
import { PlatformAiModels } from './platform-ai-models';

/** «Probar» (mockup web-66): asks the model at once and shows its answer and how long it took. */
@Component({
  selector: 'app-ai-model-test-dialog',
  imports: [Dialog, Icon],
  template: `
    <app-dialog [open]="true" [title]="'Probar ' + model().label" (closed)="closed.emit()">
      <p class="lead">Le hace una pregunta de ejemplo. No le escribe a ningún cliente.</p>
      @if (result(); as r) {
        <div class="quote"><small>Pregunta</small>{{ r.question }}</div>
        @if (r.failure) {
          <p class="form-alert" role="alert"><app-icon name="alert" /><span>No respondió: {{ reason(r.failure, model().provider) }}.</span></p>
        } @else {
          <div class="quote"><small>Respuesta</small>{{ r.answer }}</div>
          <p class="form-alert ok" role="status"><app-icon name="check" /><span>Respondió en {{ seconds(r.ms) }}.</span></p>
        }
      } @else if (error()) {
        <p class="form-alert" role="alert"><app-icon name="alert" /><span>{{ error() }}</span></p>
      } @else {
        <div class="quote" role="status" aria-label="Esperando su respuesta"><small>Respuesta</small><span class="sk" style="width: 85%"></span><span class="sk" style="width: 55%"></span></div>
        <p class="wait">Puede tardar hasta medio minuto.</p>
      }
      <ng-container dialog-actions>
        <button type="button" class="btn" [disabled]="busy()" [attr.aria-busy]="busy()" (click)="run()"><span>Probar otra vez</span></button>
        <button type="button" class="btn btn--primary" (click)="closed.emit()"><span>Listo</span></button>
      </ng-container>
    </app-dialog>
  `,
  styles: `
    .quote { border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 11px 13px; font-size: 13.5px; line-height: 1.5; overflow-wrap: anywhere; }
    .quote small { display: block; font-size: 12.5px; color: var(--color-text-muted); margin-bottom: 2px; }
    .quote .sk { margin: 6px 0; }
    .wait { font-size: 13px; color: var(--color-text-muted); }
  `,
})
export class AiModelTestDialog implements OnInit {
  private readonly remote = inject(PlatformAiModels);

  readonly model = input.required<ApiAiModel>();
  readonly closed = output<void>();
  /** It answered or failed: how it is doing changed on the server. */
  readonly tested = output<void>();

  protected readonly reason = failureText;
  protected readonly seconds = secondsText;
  protected readonly result = signal<ApiAiModelTest | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal(false);

  ngOnInit(): void {
    void this.run();
  }

  protected async run(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.result.set(null);
    this.error.set(null);
    try {
      this.result.set(await this.remote.test(this.model().name));
      this.tested.emit();
    } catch (error) {
      this.error.set(toApiFailure(error).message);
    } finally {
      this.busy.set(false);
    }
  }
}
