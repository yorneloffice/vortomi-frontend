import { TestBed } from '@angular/core/testing';
import { ApiClient } from '../api/api-client';
import { provideApiConfig } from '../api/api-config';
import { CompanyData } from '../company-data';
import { Directory } from '../directory';
import { RemoteSession } from './remote-session';

/** A server that answers each company only when the test says so. */
function setup() {
  const waiting = new Map<string, { answer: () => void; fail: () => void }>();
  const body = (path: string) => (path.endsWith('/me') ? { tenantId: path.split('/')[0], userId: 'u', role: 'agent', canSeeOthers: false } : path.endsWith('/settings') ? { workMode: 'sales_and_support', businessHours: [], awayMessage: '' } : { items: [] });
  const gates = new Map<string, Promise<void>>();
  const gate = (tenant: string) => {
    if (!gates.has(tenant)) gates.set(tenant, new Promise((resolve, reject) => waiting.set(tenant, { answer: resolve, fail: () => reject(new Error('down')) })));
    return gates.get(tenant)!;
  };
  const api = { company: (tenantId: string, resource: string) => `${tenantId}/${resource}`, get: (path: string) => gate(path.split('/')[0]!).then(() => body(path)) };
  TestBed.configureTestingModule({
    providers: [provideApiConfig({ mode: 'api', baseUrl: '/api', supabase: null }), { provide: ApiClient, useValue: api }],
  });
  return { session: TestBed.inject(RemoteSession), company: TestBed.inject(CompanyData), waiting };
}

describe('opening a company', () => {
  // Everything that waits for the first load is answered before the test closes.
  afterEach(() => {
    TestBed.inject(Directory).markRemoteReady();
    TestBed.tick();
  });

  it('waits until its data is in', async () => {
    const { session, company, waiting } = setup();
    const opening = session.loadCompany('a');
    expect(company.fetching()).toBe('loading');
    waiting.get('a')!.answer();
    await opening;
    expect(company.fetching()).toBeNull();
    expect(company.ready()).toBe(true);
  });

  it('says it failed, and lets the guards decide instead of waiting forever', async () => {
    const { session, company, waiting } = setup();
    const opening = session.loadCompany('a');
    waiting.get('a')!.fail();
    await expect(opening).rejects.toThrow('down');
    expect(company.fetching()).toBe('failed');
    TestBed.tick();
    await company.loaded;
  });

  it('an earlier company that answers late does not end the wait for the one chosen', async () => {
    const { session, company, waiting } = setup();
    const first = session.loadCompany('a');
    const second = session.loadCompany('b');
    waiting.get('a')!.answer();
    await first;
    expect(company.fetching()).toBe('loading');
    waiting.get('b')!.answer();
    await second;
    expect(company.fetching()).toBeNull();
  });
});
