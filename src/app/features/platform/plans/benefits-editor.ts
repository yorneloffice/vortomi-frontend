import { Component, input, model, signal } from '@angular/core';
import { Icon } from '../../../shared/ui/icon';
import { MAX_BENEFITS } from './plan.models';

/** The benefits as they are saved: trimmed, without empty ones, with the one typed but not added yet. */
export const withPending = (benefits: string[], pending: string): string[] => [...benefits, pending].map((b) => b.trim()).filter(Boolean).slice(0, MAX_BENEFITS);

/**
 * A plan's benefits, one per row: write, remove, drag to order, and a last row that adds one
 * (mockup web-34). Shared by the paid plans and the free one.
 */
@Component({
  selector: 'app-benefits-editor',
  imports: [Icon],
  template: `
    <span class="label">{{ label() }} <span class="opt">{{ benefits().length }} de {{ max }}</span></span>
    @if (benefits().length) {
      <ul>
        @for (benefit of benefits(); track $index; let i = $index) {
          <li [class.dragging]="dragging() === i" draggable="true" (dragstart)="dragStart(i, $event)" (dragover)="dragOver(i, $event)" (drop)="dragEnd($event)" (dragend)="dragEnd()">
            <span class="handle" aria-hidden="true">⋮⋮</span>
            <input class="input" maxlength="120" [attr.aria-label]="'Beneficio ' + (i + 1)" [value]="benefit" (input)="set(i, text($event))" />
            <button type="button" class="icon-btn danger" [attr.aria-label]="'Quitar ' + benefit" (click)="remove(i)"><app-icon name="x" /></button>
          </li>
        }
      </ul>
    }
    @if (benefits().length < max) {
      <div class="add">
        <span aria-hidden="true"></span>
        <input class="input" maxlength="120" placeholder="Ej.: Soporte prioritario" aria-label="Nuevo beneficio" [value]="pending()"
          (input)="pending.set(text($event))" (keydown.enter)="add($event)" />
        <button type="button" class="btn btn--primary plus" aria-label="Agregar beneficio" [disabled]="!pending().trim()" (click)="add()"><app-icon name="plus" /></button>
      </div>
    }
  `,
  styles: `
    .opt { font-weight: 400; color: var(--color-text-muted); }
    ul { list-style: none; display: flex; flex-direction: column; gap: 8px; }
    /* The benefits and the row that adds one share the same columns: handle, field, button. */
    li, .add { display: grid; grid-template-columns: 18px minmax(0, 1fr) 42px; gap: 8px; align-items: center; }
    .icon-btn { justify-self: center; }
    .plus { width: 42px; height: 42px; padding: 0; justify-content: center; }
    li.dragging { opacity: 0.4; }
    .handle { color: var(--color-text-faint); letter-spacing: -2px; cursor: grab; }
  `,
  host: { class: 'field' },
})
export class BenefitsEditor {
  readonly label = input('Beneficios');
  readonly benefits = model.required<string[]>();
  /** Typed in the last row and not added yet: whoever saves keeps it (withPending). */
  readonly pending = model('');

  protected readonly max = MAX_BENEFITS;
  protected readonly dragging = signal<number | null>(null);

  protected text(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected set(index: number, value: string): void {
    this.benefits.update((list) => list.map((b, i) => (i === index ? value : b)));
  }

  protected add(event?: Event): void {
    event?.preventDefault();
    const benefit = this.pending().trim();
    if (!benefit || this.benefits().length >= MAX_BENEFITS) return;
    this.benefits.update((list) => [...list, benefit]);
    this.pending.set('');
  }

  protected remove(index: number): void {
    this.benefits.update((list) => list.filter((_, i) => i !== index));
  }

  protected dragStart(index: number, event: DragEvent): void {
    this.dragging.set(index);
    event.dataTransfer?.setData('text/plain', String(index));
  }

  protected dragOver(index: number, event: DragEvent): void {
    const from = this.dragging();
    if (from === null) return;
    event.preventDefault();
    if (from === index) return;
    const benefits = [...this.benefits()];
    const [moved] = benefits.splice(from, 1);
    benefits.splice(index, 0, moved!);
    this.benefits.set(benefits);
    this.dragging.set(index);
  }

  protected dragEnd(event?: DragEvent): void {
    event?.preventDefault();
    this.dragging.set(null);
  }
}
