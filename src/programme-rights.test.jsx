/* eslint-disable import/no-extraneous-dependencies -- Vitest runs from the frontend assembly */
import {
  describe, expect, it, vi,
} from 'vitest';
import {
  RIGHT_BENEFIT_PLAN_CREATE,
  RIGHT_BENEFIT_PLAN_DELETE,
  RIGHT_BENEFIT_PLAN_SEARCH,
  RIGHT_BENEFIT_PLAN_UPDATE,
  RIGHT_PROGRAMME_CREATE,
  RIGHT_PROGRAMME_DELETE,
  RIGHT_PROGRAMME_MEMBERS,
  RIGHT_PROGRAMME_SEARCH,
  RIGHT_PROGRAMME_UPDATE,
} from './constants';

// The module registration only needs fe-core's names to exist: every export is an identity
// function, which serves the higher-order components applied at import time and can be extended.
vi.mock('@openimis/fe-core', () => {
  function identity(value) { return value; }
  return new Proxy({}, {
    get: (target, name) => (name === 'then' ? undefined : identity),
    has: () => true,
  });
});

const { SocialProtectionModule } = await import('./index');

const routes = SocialProtectionModule({})['core.Router'];

describe('programme rights', () => {
  it('are the programme rights of the backend, apart from the benefit plan rights', () => {
    const programme = [
      RIGHT_PROGRAMME_SEARCH, RIGHT_PROGRAMME_CREATE, RIGHT_PROGRAMME_UPDATE, RIGHT_PROGRAMME_DELETE,
      RIGHT_PROGRAMME_MEMBERS,
    ];
    expect(programme).toEqual([161001, 161002, 161003, 161004, 161005]);
    const benefitPlan = [
      RIGHT_BENEFIT_PLAN_SEARCH, RIGHT_BENEFIT_PLAN_CREATE, RIGHT_BENEFIT_PLAN_UPDATE, RIGHT_BENEFIT_PLAN_DELETE,
    ];
    expect(programme.filter((right) => benefitPlan.includes(right))).toEqual([]);
  });

  it('show the programmes menu entry with the programme search right only', () => {
    const entry = routes.find((route) => route.id === 'socialProtection.programmes');

    expect(entry.rights).toEqual([161001]);
  });

  it('open the programme page with any right that acts on a programme', () => {
    const page = routes.find((route) => route.path === 'programmes/programme/:programme_uuid?');

    expect([...page.rights].sort()).toEqual(
      [RIGHT_PROGRAMME_CREATE, RIGHT_PROGRAMME_UPDATE, RIGHT_PROGRAMME_DELETE, RIGHT_PROGRAMME_MEMBERS].sort(),
    );
  });
});
