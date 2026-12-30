import { Component, computed, inject } from '@angular/core';
import { Icon } from '../../shared/ui/icon';
import { SelectMenu } from '../../shared/ui/select-menu';
import { Switch } from '../../shared/ui/switch';
import { ALERT_MOMENTS, type AlertMoment, AlertPreferences, REMINDERS } from './alert-preferences';

/** «Mi perfil → Avisos» (mockup web-67): when this device rings. */
@Component({
  selector: 'app-alert-settings-card',
  imports: [Icon, SelectMenu, Switch],
  template: `
    @let s = preferences.settings();
    <h3>Avisos</h3>
    <div class="row">
      <div class="text"><b>Avisos en este equipo</b><small>Sonido y notificación, aunque estés en otra ventana.</small></div>
      <app-switch label="Avisos en este equipo" [checked]="s.on" (toggled)="turn($event)" />
    </div>
    @if (s.on) {
      @switch (preferences.permission()) {
        @case ('default') {
          <div class="form-alert warn">
            <app-icon name="alert" /><span class="grow">Falta tu permiso para que el navegador muestre las notificaciones.</span>
            <button type="button" class="btn btn--sm" (click)="preferences.askPermission()"><span>Permitir</span></button>
          </div>
        }
        @case ('denied') {
          <p class="form-alert warn"><app-icon name="alert" /><span>El navegador tiene bloqueadas las notificaciones de Vortomi. Actívalas en el candado que está junto a la dirección de la página.</span></p>
        }
      }
      <div class="field">
        <span class="label">Avisarme cuando</span>
        <app-select-menu label="Avisarme cuando" [options]="moments" [value]="s.moment" (picked)="setMoment($event)" />
      </div>
      <div class="field">
        <span class="label">Recordar si nadie responde</span>
        <app-select-menu label="Recordar si nadie responde" [options]="reminders" [value]="remindAfter()" (picked)="preferences.update({ remindAfter: +$event })" />
      </div>
      <p class="form-alert info"><app-icon name="info" /><span>Si el chat tiene encargado, le avisa a esa persona y a los administradores. Si no tiene, solo a los administradores. Vortomi debe estar abierto en el navegador.</span></p>
    }
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: 14px; }
    h3 { font-size: 15.5px; font-weight: 600; }
    .row { display: flex; align-items: center; gap: 14px; }
    .text { flex: 1; min-width: 0; }
    .text b { display: block; font-weight: 600; font-size: 14px; color: var(--color-text); }
    .text small { font-size: 13px; color: var(--color-text-muted); }
    .grow { flex: 1; }
    .form-alert { align-items: center; margin: 0; }
  `,
})
export class AlertSettingsCard {
  protected readonly preferences = inject(AlertPreferences);
  protected readonly moments = ALERT_MOMENTS;
  protected readonly reminders = REMINDERS;
  protected readonly remindAfter = computed(() => String(this.preferences.settings().remindAfter));

  protected turn(on: boolean): void {
    this.preferences.update({ on });
    if (on && this.preferences.permission() === 'default') void this.preferences.askPermission();
  }

  protected setMoment(value: string): void {
    this.preferences.update({ moment: value as AlertMoment });
  }
}
