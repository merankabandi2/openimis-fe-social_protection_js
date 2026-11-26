import {
  describe, it, expect, vi,
} from 'vitest';

vi.mock('@openimis/fe-core', () => {
  let next = 0;
  const uuid = () => `generated-${(next += 1)}`;
  return {
    baseApiUrl: '/api',
    decodeId: (id) => id,
    dispatchMutationDefault: vi.fn(),
    dispatchMutationErr: vi.fn(),
    dispatchMutationReq: vi.fn(),
    dispatchMutationResp: vi.fn(),
    formatGQLString: (s) => s,
    formatGraphQLError: vi.fn(),
    formatMutation: vi.fn((type, input, label) => ({ clientMutationId: uuid(), payload: `${type}(${input}) ${label}` })),
    formatPageQuery: vi.fn(),
    formatPageQueryWithCount: vi.fn(),
    formatQuery: vi.fn(),
    formatServerError: vi.fn(),
    mutationErrorText: (errors) => errors.map((e) => e.message).join('; '),
    waitForMutation: vi.fn((clientMutationId) => ({ type: 'WAIT', clientMutationId })),
    graphql: vi.fn(() => ({ type: 'GRAPHQL' })),
    graphqlWithVariables: vi.fn(() => ({ type: 'GRAPHQL_WITH_VARIABLES' })),
    pageInfo: vi.fn(),
    parseData: vi.fn(),
    // Same contract as fe-core: an id is generated only when params carries none.
    prepareMutation: (operation, input, params = {}) => {
      const clientMutationId = params.clientMutationId ?? uuid();
      return {
        operation,
        variables: { input: { ...input, ...params, clientMutationId } },
        clientMutationId,
      };
    },
  };
});

const { graphqlWithVariables } = await import('@openimis/fe-core');
const { resolveTask } = await import('./actions');
const actions = await import('./actions');
const fe = await import('@openimis/fe-core');

const TASK = { id: 'task-1' };
const USER = { id: 'user-1' };

const lastCall = () => {
  const [, variables, , meta] = graphqlWithVariables.mock.calls.at(-1);
  return { variables, meta };
};

describe('resolveTask', () => {
  it.each([
    ['APPROVED', null],
    ['FAILED', null],
    ['ACCEPT', ['record-1']],
    ['REJECT', ['record-1', 'record-2']],
  ])('journals the clientMutationId it sends (%s)', (outcome, records) => {
    resolveTask(TASK, 'Resolving task', USER, outcome, records);

    const { variables, meta } = lastCall();
    // The journal polls the backend by meta.clientMutationId; any other id
    // than the one sent leaves the entry pending forever.
    expect(variables.clientMutationId).toBeTruthy();
    expect(meta.clientMutationId).toBe(variables.clientMutationId);
  });

  it('sends the mutation label', () => {
    resolveTask(TASK, 'Resolving task', USER, 'APPROVED');

    expect(lastCall().variables.clientMutationLabel).toBe('Resolving task');
  });
});

describe('programme actions', () => {
  const run = async (action, response) => {
    const dispatch = vi.fn(async (a) => (typeof a === 'function' ? a(dispatch) : (a?.type === 'GRAPHQL' ? response : a)));
    const outcome = await action(dispatch);
    return { dispatch, outcome };
  };

  it('sends the programme of a new benefit plan only', () => {
    const uuid = '0a1b2c3d-0000-4000-8000-0000000000AA';
    expect(actions.formatBenefitPlanGQL({ code: 'C', programme: { uuid } }))
      .toContain(`programmeId: "${uuid.toLowerCase()}"`);
    expect(actions.formatBenefitPlanGQL({ id: 'plan-1', code: 'C', programme: { uuid } }))
      .not.toContain('programmeId');
  });

  it('sends no programme for a benefit plan without one', () => {
    expect(actions.formatBenefitPlanGQL({ code: 'C' })).not.toContain('programmeId');
  });

  it('detaches a benefit plan by omitting the programme', () => {
    const { formatMutation } = vi.mocked(fe);
    actions.setBenefitPlanProgramme('plan-1', null, 'label');
    actions.setBenefitPlanProgramme('plan-1', 'prog-1', 'label');

    const [detach, move] = formatMutation.mock.calls.slice(-2).map((call) => call[1]);
    expect(detach).not.toContain('programmeId');
    expect(move).toContain('programmeId: "prog-1"');
  });

  it('resolves with the mutation log outcome once the request is accepted', async () => {
    const { dispatch, outcome } = await run(
      actions.addProgrammeMembers('prog-1', ['u1', 'u2'], 'label'),
      { payload: { data: {} } },
    );

    expect(outcome).toMatchObject({ type: 'WAIT' });
    expect(dispatch).toHaveBeenCalled();
  });

  it('resolves with a failed outcome when the request is refused outright', async () => {
    const { outcome } = await run(
      actions.deleteProgramme({ id: 'prog-1' }, 'label'),
      { payload: { errors: [{ message: 'social_protection.programme.not_a_member' }] } },
    );

    expect(outcome).toEqual({ status: 1, error: 'social_protection.programme.not_a_member' });
  });
});
