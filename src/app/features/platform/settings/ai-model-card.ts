import { Component, input, output } from '@angular/core';
import { Icon } from '../../../shared/ui/icon';
import { Pill } from '../../../shared/ui/pill';
import { Switch } from '../../../shared/ui/switch';
import type { ModelCard } from './ai-models.rules';

/** One model of «Inteligencia artificial» (mockup web-66): its place, how it is doing, and its controls. */
@Component({
  selector: 'app-ai-model-card',
  imports: [Icon, Pill, Switch],
  template: `
    @let c = card();
    @let m = c.model;
    <article class="card" [class.off]="!c.enabled">
      <span class="place" [class.none]="!c.place" aria-hidden="true">{{ c.place ?? '–' }}</span>
      <div class="text">
        <h3>{{ m.label }} <app-pill [tone]="c.pill.tone">{{ c.pill.text }}</app-pill></h3>
        <p class="by">Por {{ m.provider }}</p>
        <p [class]="'line ' + c.line.look">
          @if (c.line.look !== 'plain') { <app-icon [name]="c.line.look === 'ok' ? 'check' : 'alert'" /> }
          <span>{{ c.line.text }}</span>
        </p>
      </div>
      <div class="controls">
        @if (c.enabled) {
          <div class="move">
            <button type="button" class="up" [disabled]="!c.canUp || busy()" [attr.aria-label]="'Subir ' + m.label" (click)="move.emit(-1)"><app-icon name="down" /></button>
            <button type="button" [disabled]="!c.canDown || busy()" [attr.aria-label]="'Bajar ' + m.label" (click)="move.emit(1)"><app-icon name="down" /></button>
          </div>
        }
        <button type="button" class="btn btn--sm" [disabled]="!m.hasKey || busy()" (click)="test.emit()"><span>Probar</span></button>
        <app-switch [checked]="c.enabled" [label]="'Usar ' + m.label + ' por ' + m.provider" [disabled]="!m.hasKey || busy()" (toggled)="toggle.emit()" />
      </div>
    </article>
  `,
  styles: `
    :host { display: block; }
    article { display: flex; align-items: flex-start; gap: 14px; padding: 15px 16px; }
    .place { width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; flex: none; font-weight: 700; background: var(--color-primary); color: var(--color-on-primary); }
    .place.none { background: var(--color-surface-hover); color: var(--color-text-muted); }
    .text { flex: 1; min-width: 0; }
    h3 { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; font-size: 15px; font-weight: 600; }
    .off h3 { color: var(--color-text-2); }
    .by { font-size: 13px; color: var(--color-text-muted); margin-top: 2px; }
    .line { display: flex; gap: 7px; margin-top: 7px; font-size: 13px; line-height: 1.45; color: var(--color-text-2); --icon-size: 15px; }
    .line app-icon { margin-top: 2px; flex: none; }
    .ok app-icon { color: var(--color-success); }
    .bad app-icon { color: var(--color-danger); }
    .plain { color: var(--color-text-muted); }
    .controls { display: flex; align-items: center; gap: 10px; flex: none; }
    .move { display: flex; border: 1px solid var(--color-border); border-radius: var(--radius-sm); overflow: hidden; }
    .move button { width: 34px; height: 32px; display: grid; place-items: center; border: 0; background: var(--color-surface); color: var(--color-text-2); cursor: pointer; --icon-size: 16px; }
    .move button + button { border-left: 1px solid var(--color-border); }
    .move button:hover:not(:disabled) { background: var(--color-surface-hover); color: var(--color-primary-text); }
    .move button:focus-visible { outline: 2px solid var(--color-primary); outline-offset: -2px; }
    .move button:disabled { opacity: 0.35; cursor: not-allowed; }
    .up app-icon { transform: rotate(180deg); }
    @media (max-width: 720px) {
      article { flex-wrap: wrap; }
      .text { flex-basis: calc(100% - 44px); }
      .controls { width: 100%; padding-left: 44px; }
      .controls app-switch { margin-left: auto; }
    }
  `,
})
export class AiModelCard {
  readonly card = input.required<ModelCard>();
  readonly busy = input(false);
  readonly move = output<-1 | 1>();
  readonly toggle = output<void>();
  readonly test = output<void>();
}
