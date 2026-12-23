import type { ChannelAccount } from '../shared/api/models';
import { channelNotices } from './channel-notices';

const channel = (overrides: Partial<ChannelAccount> = {}): ChannelAccount => ({
  id: 'ch_a',
  tenantId: 'ten_a',
  label: 'Citas',
  displayNumber: '0241-555-0120',
  phoneNumberId: '1',
  wabaId: '2',
  status: 'connected',
  qualityRating: 'high',
  messagingTier: 1000,
  coexistence: false,
  color: '#000',
  accessExpiresAt: null,
  ...overrides,
});

describe('channelNotices', () => {
  it('says nothing while every number works', () => {
    expect(channelNotices([channel()], true)).toEqual([]);
  });

  it('says nothing about a number the company itself took out of Vortomi (its card says so)', () => {
    expect(channelNotices([channel({ status: 'disconnected', statusReason: 'removed' })], true)).toEqual([]);
  });

  it('warns about a disconnected number and tells each role who fixes it', () => {
    const [admin] = channelNotices([channel({ status: 'disconnected' })], true);
    const [agent] = channelNotices([channel({ status: 'disconnected' })], false);
    expect(admin).toMatchObject({ severity: 'stopped', headline: 'Citas no recibe mensajes', title: 'Citas · 0241-555-0120', action: { label: 'Reconectar', path: '/channels-and-team' } });
    expect(admin?.detail).not.toContain('Avísale');
    expect(agent?.action).toBeNull();
    expect(agent?.detail).toContain('Avísale a la administración');
  });

  it('says why: the owner disconnected it from the phone, and how to bring it back', () => {
    const [notice] = channelNotices([channel({ status: 'disconnected', statusReason: 'owner_disconnected' })], true);
    expect(notice?.detail).toBe('Se desconectó de Vortomi desde el teléfono. No llegan mensajes y el agente no responde.');
    expect(notice?.action?.label).toBe('Reconectar');
  });

  it('a ban is not something reconnecting fixes', () => {
    const [notice] = channelNotices([channel({ status: 'disconnected', statusReason: 'banned' })], true);
    expect(notice?.headline).toBe('Meta bloqueó Citas');
    expect(notice?.action?.label).toBe('Ver número');
  });

  it('warns a week before the connection with Meta expires, and when it did', () => {
    const now = new Date('2026-10-09T10:00:00-04:00');
    expect(channelNotices([channel({ accessExpiresAt: '2026-10-20T10:00:00-04:00' })], true, now)).toEqual([]);
    expect(channelNotices([channel({ accessExpiresAt: '2026-10-12T10:00:00-04:00' })], true, now)[0]).toMatchObject({ severity: 'warning', headline: 'La conexión de Citas vence en 3 días' });
    expect(channelNotices([channel({ accessExpiresAt: '2026-10-08T10:00:00-04:00' })], true, now)[0]).toMatchObject({ severity: 'stopped', headline: 'Citas no puede responder', detail: 'Venció su conexión con Meta. El agente no responde.' });
  });

  it('warns about a restricted number', () => {
    expect(channelNotices([channel({ status: 'restricted' })], true)[0]).toMatchObject({ severity: 'danger', headline: 'Meta restringió Citas' });
  });
});
