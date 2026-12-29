import { TestBed } from '@angular/core/testing';
import type { ApiAiModel } from '../../../shared/api/contract';
import { Confirm, type ConfirmRequest } from '../../../shared/ui/confirm';
import { AiModelsSettings } from './ai-models-settings';
import type { ModelChoice } from './ai-models.rules';
import { PlatformAiModels } from './platform-ai-models';

const model = (name: string, enabled: boolean): ApiAiModel => ({
  name, label: name, provider: 'P', enabled, hasKey: true, switchedAt: null, switchedBy: null, lastAnswerAt: null, lastFailureAt: null, lastFailure: null, answersToday: 0,
});

describe('«Inteligencia artificial» (mockup web-66)', () => {
  const saved: ModelChoice[][] = [];
  const asked: ConfirmRequest[] = [];
  const button = (root: HTMLElement, text: string) => [...root.querySelectorAll('button')].find((b) => b.textContent?.trim() === text)!;

  async function open() {
    saved.length = asked.length = 0;
    const remote = {
      read: async () => [model('a', true), model('b', false)],
      save: async (list: ModelChoice[]) => (saved.push(list), list.map((c) => model(c.name, c.enabled))),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: PlatformAiModels, useValue: remote },
        { provide: Confirm, useValue: { ask: async (request: ConfirmRequest) => (asked.push(request), false) } },
      ],
    });
    const fixture = TestBed.createComponent(AiModelsSettings);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const flip = async (index: number) => {
      root.querySelectorAll<HTMLButtonElement>('app-switch button')[index]?.click();
      await fixture.whenStable();
    };
    const save = async () => {
      button(root, 'Guardar cambios').click();
      await fixture.whenStable();
    };
    return { root, flip, save };
  }

  it('changes nothing until it is saved, and then sends the whole list in order', async () => {
    const { root, flip, save } = await open();
    expect(button(root, 'Guardar cambios').disabled).toBe(true);
    await flip(1);
    expect(saved).toEqual([]);
    await save();
    expect(saved).toEqual([[{ name: 'a', enabled: true }, { name: 'b', enabled: true }]]);
    expect(button(root, 'Guardar cambios').disabled).toBe(true);
  });

  it('turning all of them off asks first, and «no» saves nothing', async () => {
    const { flip, save } = await open();
    await flip(0);
    await save();
    expect(asked[0]).toMatchObject({ danger: true, confirmLabel: 'Sí, apagar todas' });
    expect(saved).toEqual([]);
  });
});
