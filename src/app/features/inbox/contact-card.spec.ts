import { TestBed } from '@angular/core/testing';
import { ContactCard } from './contact-card';

function setup(narrow: boolean): ContactCard {
  TestBed.resetTestingModule();
  vi.stubGlobal('matchMedia', () => ({ matches: narrow, addEventListener: () => undefined, removeEventListener: () => undefined }));
  return TestBed.inject(ContactCard);
}

describe('ContactCard', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  it('starts closed', () => {
    expect(setup(false).open()).toBe(false);
    expect(setup(true).open()).toBe(false);
  });

  it('stays open beside the chat, also in the next conversation and after reloading', () => {
    const card = setup(false);
    card.show();
    card.uncover();
    expect(card.open()).toBe(true);
    expect(setup(false).open()).toBe(true);
    setup(false).hide();
    expect(setup(false).open()).toBe(false);
  });

  it('over the chat it is for one conversation only', () => {
    const card = setup(true);
    card.show();
    expect(card.open()).toBe(true);
    card.uncover();
    expect(card.open()).toBe(false);
  });

  it('left open on a wide screen, it does not cover the chat on a phone', () => {
    setup(false).show();
    expect(setup(true).open()).toBe(false);
  });
});
