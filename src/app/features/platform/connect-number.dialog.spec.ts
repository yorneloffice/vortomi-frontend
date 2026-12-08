import { TestBed } from '@angular/core/testing';
import type { ApiWabaLookup } from '../../shared/api/contract';
import { ConnectNumberDialog } from './connect-number.dialog';
import { PlatformData } from './platform.data';

const TOKEN = 'EAAtoken1234567890abcdef';
const LOOKUP: ApiWabaLookup = {
  wabaTakenBy: null,
  businessVerified: true,
  numbers: [
    { phoneNumberId: '1', displayNumber: '+58 414-555-0199', verifiedName: 'Agua La Campiña', nameStatus: 'APPROVED', takenBy: null, alreadyHere: false, removedHere: false },
    { phoneNumberId: '2', displayNumber: '+58 412-555-0150', verifiedName: 'La Campiña Delivery', nameStatus: 'APPROVED', takenBy: null, alreadyHere: false, removedHere: true },
    { phoneNumberId: '3', displayNumber: '+58 424-555-0177', verifiedName: 'Otra', nameStatus: 'APPROVED', takenBy: 'Mueblería Valle', alreadyHere: false, removedHere: false },
  ],
};

async function setup() {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true; };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.open = false; };
  const data = {
    lookup: vi.fn(() => Promise.resolve(LOOKUP)),
    connectNumber: vi.fn(() => Promise.resolve({ revived: true, subscribed: true })),
  };
  TestBed.configureTestingModule({ providers: [{ provide: PlatformData, useValue: data }] });
  const fixture = TestBed.createComponent(ConnectNumberDialog);
  fixture.componentRef.setInput('tenantId', 't-1');
  fixture.componentRef.setInput('tenantName', 'La Campiña');
  fixture.componentRef.setInput('open', true);
  await fixture.whenStable();
  const host = fixture.nativeElement as HTMLElement;
  const connected = vi.fn();
  fixture.componentInstance.connected.subscribe(connected);
  const type = async (selector: string, text: string) => {
    const input = host.querySelector<HTMLInputElement>(selector)!;
    input.value = text;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  };
  const search = async () => {
    host.querySelector<HTMLFormElement>('form.search')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  };
  const numbers = () => [...host.querySelectorAll<HTMLButtonElement>('button.number')];
  const save = () => [...host.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === 'Conectar número')!;
  return { fixture, host, data, connected, type, search, numbers, save };
}

describe('ConnectNumberDialog (mockup web-55)', () => {
  it('searches only with an account and a token, and never another company’s number', async () => {
    const { data, type, search, numbers, save } = await setup();
    await search();
    expect(data.lookup).not.toHaveBeenCalled();
    await type('#kn-waba', '1523 4108');
    await type('#kn-token', TOKEN);
    await search();
    expect(data.lookup).toHaveBeenCalledWith('t-1', '1523 4108', TOKEN);
    expect(numbers().map((b) => b.disabled)).toEqual([false, false, true]);
    expect(numbers()[2]!.textContent).toContain('Es de Mueblería Valle');
    expect(save().disabled).toBe(true);
  });

  it('a number the company took out comes back with its conversations, under the name typed', async () => {
    const { fixture, host, data, connected, type, search, numbers, save } = await setup();
    await type('#kn-waba', '15234108');
    await type('#kn-token', TOKEN);
    await search();
    numbers()[1]!.click();
    await fixture.whenStable();
    expect(host.textContent).toContain('vuelve con sus conversaciones');
    expect(host.querySelector<HTMLInputElement>('#kn-label')!.value).toBe('La Campiña Delivery');
    await type('#kn-label', 'Delivery');
    save().click();
    await fixture.whenStable();
    expect(data.connectNumber).toHaveBeenCalledWith('t-1', { wabaId: '15234108', accessToken: TOKEN, phoneNumberId: '2', displayNumber: '+58 412-555-0150', label: 'Delivery' });
    expect(connected).toHaveBeenCalledWith({ label: 'Delivery', revived: true, subscribed: true });
  });
});
