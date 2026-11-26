/* eslint-disable import/no-extraneous-dependencies -- Vitest runs from the frontend assembly */
import {
  beforeEach, describe, expect, it, vi,
} from 'vitest';

const providers = [];
vi.mock('@openimis/fe-core', () => ({
  registerRequestHeaderProvider: (provider) => providers.push(provider),
}));

const UUID_A = '0a1b2c3d-0000-4000-8000-000000000001';
const UUID_B = '0a1b2c3d-0000-4000-8000-000000000002';

const load = async () => {
  vi.resetModules();
  providers.length = 0;
  return import('./programme-context');
};

describe('programme context', () => {
  beforeEach(() => window.localStorage.clear());

  it('sends the active programme as the X-Programme header', async () => {
    const context = await load();
    context.setProgrammeChoice(UUID_A.toUpperCase());

    expect(providers[0]()).toEqual({ 'X-Programme': UUID_A });
  });

  it.each([
    ['nothing chosen', null],
    ['all programmes', 'all'],
    ['a value that is not a uuid', 'not-a-uuid'],
  ])('sends no header for %s', async (_, value) => {
    const context = await load();
    context.setProgrammeChoice(value);

    expect(providers[0]()).toEqual({});
  });

  it('ignores a stored value that is not a uuid', async () => {
    window.localStorage.setItem('socialProtection.activeProgramme', "x'; drop");
    const context = await load();

    expect(context.getProgrammeChoiceAtLoad()).toBeNull();
    expect(providers[0]()).toEqual({});
  });

  it('keeps the stored choice for the next load', async () => {
    const context = await load();
    expect(context.setProgrammeChoice(UUID_B)).toBe(true);

    const next = await load();
    expect(next.getProgrammeChoiceAtLoad()).toBe(UUID_B);
  });

  describe('resolveProgrammeChoice', () => {
    const member = (uuid, isDefault = false) => ({ isDefault, programme: { uuid } });

    it('keeps "all programmes"', async () => {
      const { resolveProgrammeChoice } = await load();
      expect(resolveProgrammeChoice([member(UUID_A)], 'all')).toBe('all');
    });

    it('keeps a stored choice that is still a membership', async () => {
      const { resolveProgrammeChoice } = await load();
      expect(resolveProgrammeChoice([member(UUID_A, true), member(UUID_B)], UUID_B)).toBe(UUID_B);
    });

    it('falls back to the default when the stored choice is no longer a membership', async () => {
      const { resolveProgrammeChoice } = await load();
      expect(resolveProgrammeChoice([member(UUID_A), member(UUID_B, true)], UUID_A.replace('1', '9'))).toBe(UUID_B);
    });

    it('selects the only membership', async () => {
      const { resolveProgrammeChoice } = await load();
      expect(resolveProgrammeChoice([member(UUID_A)], null)).toBe(UUID_A);
    });

    it('selects nothing among several memberships without default', async () => {
      const { resolveProgrammeChoice } = await load();
      expect(resolveProgrammeChoice([member(UUID_A), member(UUID_B)], null)).toBeNull();
    });
  });
});
