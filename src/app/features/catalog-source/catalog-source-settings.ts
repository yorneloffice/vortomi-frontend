import { Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { toApiFailure } from '../../core/api/api-error';
import { Session } from '../../core/session';
import type { Id } from '../../shared/api/models';
import { formatShortDate, formatTime } from '../../shared/format/date-time';
import { Confirm } from '../../shared/ui/confirm';
import { Icon } from '../../shared/ui/icon';
import { PasswordField } from '../../shared/ui/password-field';
import { SelectMenu } from '../../shared/ui/select-menu';
import { Skeleton } from '../../shared/ui/skeleton';
import { Switch } from '../../shared/ui/switch';
import { Toaster } from '../../shared/ui/toaster';
import { UnsavedChanges } from '../../shared/ui/unsaved-changes';
import { formatAmount } from '../../shared/format/money';
import { CatalogExtraFields } from './catalog-extra-fields';
import { CATALOG_TEXTS } from './catalog-source-texts';
import type { CatalogAudience, CatalogConnection, CatalogConnectionView, CatalogTest } from './catalog-source.models';
import { CatalogSourceRemote } from './catalog-source-remote';
import { type AddressDraft, CURRENCY_OPTIONS, type FieldsDraft, completeFields, extraMenus, fieldMenus, previewRows, rateOf, savedFacts, startingFields, toAddress, withChange } from './catalog-source.rules';

const NO_FIELDS: FieldsDraft = { name: null, price: null, currency: null, stock: null, available: null, detail: null, otherPrice: null, rate: null };
const NEW_ADDRESS: AddressDraft = { url: '', keepKey: false, key: '' };

/**
 * «Configuración de inventario»: whether the agent reads the company's own API or Vortomi's
 * inventory, and the connection to that API in three steps (address and optional key, which field
 * is what, how the agent will see it). The company's Ajustes and its page in the console show the
 * same screen on the same connection.
 */
@Component({
  selector: 'app-catalog-source-settings',
  imports: [CatalogExtraFields, Icon, PasswordField, SelectMenu, Skeleton, Switch],
  templateUrl: './catalog-source-settings.html',
  styleUrls: ['../../shared/ui/section.scss', './catalog-source-settings.scss'],
})
export class CatalogSourceSettings {
  private readonly remote = inject(CatalogSourceRemote);
  private readonly session = inject(Session);
  private readonly confirm = inject(Confirm);
  private readonly toaster = inject(Toaster);

  readonly tenantId = input.required<Id>();
  readonly audience = input<CatalogAudience>('company');
  /** What the agent reads may have changed (the exchange-rate card depends on it). */
  readonly changed = output<void>();

  protected readonly currencies = CURRENCY_OPTIONS;
  protected readonly texts = computed(() => CATALOG_TEXTS[this.audience()]);
  protected readonly connection = signal<CatalogConnection | null>(null);
  protected readonly loaded = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly editing = signal(false);
  protected readonly working = signal<'test' | 'check' | 'save' | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly checked = signal<string | null>(null);
  protected readonly address = signal<AddressDraft>(NEW_ADDRESS);
  protected readonly test = signal<CatalogTest | null>(null);
  protected readonly fields = signal<FieldsDraft>(NO_FIELDS);

  protected readonly facts = computed(() => (this.connection() ? savedFacts(this.connection()!) : []));
  protected readonly menus = computed(() => (this.test() ? fieldMenus(this.test()!) : null));
  protected readonly extras = computed(() => (this.test() ? extraMenus(this.test()!, this.fields()) : null));
  protected readonly systemRate = computed(() => {
    const rate = this.test() && rateOf(this.test()!, this.fields());
    return rate ? formatAmount(rate, 'VES') : null;
  });
  protected readonly preview = computed(() => {
    const test = this.test();
    const fields = completeFields(this.fields());
    return test && fields ? previewRows(test, fields) : null;
  });
  private readonly dirty = computed(() => (this.editing() || !this.connection()) && JSON.stringify(this.address()) !== JSON.stringify(this.startingAddress()));
  private readonly unsaved = computed(() => this.dirty() || this.test() !== null);
  private readonly api = computed(() => this.remote.for(this.audience()));
  /** Answers that arrive after moving to another company are dropped. */
  private visit = 0;

  constructor() {
    inject(UnsavedChanges).track(this.unsaved);
    effect(() => {
      this.tenantId();
      untracked(() => void this.load());
    });
  }

  protected value(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected async load(): Promise<void> {
    const visit = ++this.visit;
    this.loaded.set(false);
    this.loadError.set(null);
    try {
      const view = await this.api().get(this.tenantId());
      if (visit !== this.visit) return;
      this.show(view);
      this.loaded.set(true);
    } catch (error) {
      if (visit === this.visit) this.loadError.set(toApiFailure(error).message);
    }
  }

  /** Another address or key: what was tested no longer says anything about it. */
  protected setAddress(change: Partial<AddressDraft>): void {
    this.address.update((a) => ({ ...a, ...change }));
    this.test.set(null);
    this.error.set(null);
  }

  protected setFields(change: Partial<FieldsDraft>): void {
    this.fields.update((f) => withChange(f, change));
    this.error.set(null);
  }

  protected edit(): void {
    this.resetForm();
    this.editing.set(true);
  }

  protected stopEditing(): void {
    this.editing.set(false);
    this.resetForm();
  }

  protected async runTest(): Promise<void> {
    const address = toAddress(this.address());
    if (typeof address === 'string') return this.error.set(address);
    await this.run('test', async () => {
      const test = await this.api().test(this.tenantId(), address);
      this.fields.set(startingFields(test, this.connection()?.fields ?? null));
      this.test.set(test);
    });
  }

  protected async check(): Promise<void> {
    await this.run('check', async () => {
      const { products } = await this.api().check(this.tenantId());
      this.checked.set(`La conexión funciona. Encontramos ${products} ${products === 1 ? 'producto' : 'productos'} con nombre y precio.`);
    });
  }

  protected async save(): Promise<void> {
    const address = toAddress(this.address());
    const fields = completeFields(this.fields());
    if (typeof address === 'string' || !fields) return;
    let left = 0;
    const saved = await this.run('save', async () => {
      const view = await this.api().save(this.tenantId(), { ...address, fields });
      left = view.saved.skipped;
      this.show(view);
      this.changed.emit();
    });
    if (!saved) return;
    this.toaster.show(left ? `Conexión guardada. ${left} ${left === 1 ? 'producto quedó' : 'productos quedaron'} fuera por no tener nombre o precio.` : 'Conexión guardada');
    if (!this.connection()?.enabled) await this.toggle(true);
  }

  protected async toggle(enabled: boolean): Promise<void> {
    const texts = this.texts();
    const done = await this.confirm.ask({
      title: enabled ? '¿Usar la API desde ahora?' : '¿Volver al inventario de Vortomi?',
      message: enabled ? texts.askOn : texts.askOff,
      confirmLabel: enabled ? 'Usar la API' : 'Usar el de Vortomi',
      cancelLabel: 'Ahora no',
      action: async () => this.show(await this.api().setEnabled(this.tenantId(), enabled)),
    });
    if (!done) return;
    this.changed.emit();
    this.toaster.show(enabled ? 'El agente ya lee los productos de la API' : 'El agente ya lee el inventario de Vortomi');
  }

  protected async remove(): Promise<void> {
    if (!this.connection()) return;
    const done = await this.confirm.ask({
      title: '¿Quitar la conexión?',
      message: 'Se borran la dirección y la clave guardadas, y el agente usa el inventario de Vortomi. La API no cambia: se puede volver a conectar cuando quieras.',
      confirmLabel: 'Quitar',
      danger: true,
      action: async () => this.show(await this.api().remove(this.tenantId())),
    });
    if (!done) return;
    this.changed.emit();
    this.toaster.show('Conexión quitada. El agente usa el inventario de Vortomi.', 'info');
  }

  /** «Laura Méndez · 22 dic 2026, 14:05»; the company sees our people as Vortomi's team. */
  protected changedText(connection: CatalogConnection): string {
    const { name, from } = connection.updatedBy;
    const who = from === 'console' ? (this.audience() === 'console' && name ? `${name} (Vortomi)` : 'Equipo de Vortomi') : (name ?? 'La empresa');
    const zone = this.audience() === 'console' ? 'America/Caracas' : this.session.timezone();
    return `${who} · ${formatShortDate(connection.updatedAt, zone)}, ${formatTime(connection.updatedAt, zone)}`;
  }

  private show(view: CatalogConnectionView): void {
    this.connection.set(view.connection);
    this.stopEditing();
  }

  private startingAddress(): AddressDraft {
    const saved = this.connection();
    return saved ? { url: saved.url, keepKey: saved.hasKey, key: '' } : NEW_ADDRESS;
  }

  private resetForm(): void {
    this.address.set(this.startingAddress());
    this.test.set(null);
    this.fields.set(NO_FIELDS);
    this.error.set(null);
    this.checked.set(null);
  }

  /** One thing at a time, with its error in the form. */
  private async run(what: 'test' | 'check' | 'save', work: () => Promise<void>): Promise<boolean> {
    if (this.working()) return false;
    this.working.set(what);
    this.error.set(null);
    this.checked.set(null);
    try {
      await work();
      return true;
    } catch (error) {
      this.error.set(toApiFailure(error).message);
      return false;
    } finally {
      this.working.set(null);
    }
  }
}
