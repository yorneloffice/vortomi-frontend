import type { ChannelAccount, Membership, MessageTemplate } from '../../shared/api/models';
import { fillTemplate, normalizePhone, parameterSlots, startableChannels, usableTemplates } from './start-conversation.rules';

const channel = (id: string, wabaId = 'w-1', removed = false) => ({ id, wabaId, statusReason: removed ? 'removed' : null }) as ChannelAccount;
const member = (role: 'admin' | 'agent', channelAccountIds: string[] = []): Membership => ({
  tenantId: 't',
  userId: 'u',
  role,
  status: 'active',
  channelAccountIds,
  canSeeOthers: role === 'admin',
});
const template = (overrides: Partial<MessageTemplate>) => ({ id: 'tpl', status: 'approved', body: 'Hola {{1}}', ...overrides }) as MessageTemplate;

describe('start conversation rules', () => {
  it('reads phones the way the server does', () => {
    expect(normalizePhone('+58 412-555 0101')).toBe('584125550101');
    expect(normalizePhone('0412 5550101')).toBe('584125550101');
    expect(normalizePhone('123')).toBeNull();
    expect(normalizePhone('+0412 5550101')).toBeNull();
  });

  it('admins write from any live number, agents only from theirs', () => {
    const all = [channel('a'), channel('b'), channel('c', 'w-1', true)];
    expect(startableChannels(all, member('admin')).map((c) => c.id)).toEqual(['a', 'b']);
    expect(startableChannels(all, member('agent', ['b', 'c'])).map((c) => c.id)).toEqual(['b']);
    expect(startableChannels(all, null)).toEqual([]);
  });

  it('only approved templates of the number’s account', () => {
    const list = [template({ id: '1' }), template({ id: '2', status: 'pending' }), template({ id: '3', wabaId: 'w-2' }), template({ id: '4', wabaId: 'w-1' })];
    expect(usableTemplates(list, channel('a')).map((t) => t.id)).toEqual(['1', '4']);
    expect(usableTemplates(list, null)).toEqual([]);
  });

  it('asks one value per variable and shows them in the preview', () => {
    expect(parameterSlots(template({ body: 'Hola {{1}}, pedido {{2}} y {{1}}' }))).toEqual([1, 2]);
    expect(parameterSlots(null)).toEqual([]);
    expect(fillTemplate('Hola {{1}}, pedido {{2}}', ['María', ''])).toBe('Hola María, pedido {{2}}');
  });
});
