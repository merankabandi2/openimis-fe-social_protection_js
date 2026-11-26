/* eslint-disable import/no-extraneous-dependencies -- Vitest runs from the frontend assembly */
import {
  afterEach, beforeEach, describe, expect, it, vi,
} from 'vitest';

vi.mock('@openimis/fe-core', () => ({ registerRequestHeaderProvider: vi.fn() }));
vi.mock('./actions', () => ({}));

const { invalidProgrammeHeaderMiddleware } = await import('./middlewares');
const { getProgrammeChoice, setProgrammeChoice } = await import('./util/programme-context');

const UUID = '0a1b2c3d-0000-4000-8000-000000000001';
const INVALID = { message: 'social_protection.programme.invalid_header' };

describe('invalidProgrammeHeaderMiddleware', () => {
  const reload = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('location', { reload });
    setProgrammeChoice(null);
  });
  afterEach(() => reload.mockClear());

  const run = (action) => {
    const next = vi.fn((a) => a);
    invalidProgrammeHeaderMiddleware()(next)(action);
    return next;
  };

  it('resets the choice to all programmes and reloads on a rejected header', () => {
    setProgrammeChoice(UUID);

    const next = run({ type: 'X_RESP', payload: { errors: [INVALID] } });

    expect(next).toHaveBeenCalledTimes(1);
    expect(getProgrammeChoice()).toBe('all');
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('reads errors nested in the response body', () => {
    setProgrammeChoice(UUID);

    run({ type: 'X_ERR', payload: { response: { errors: [INVALID] } } });

    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('does nothing when no programme is active, so the reload cannot repeat', () => {
    run({ type: 'X_RESP', payload: { errors: [INVALID] } });

    expect(reload).not.toHaveBeenCalled();
  });

  it('does nothing for other errors', () => {
    setProgrammeChoice(UUID);

    run({ type: 'X_RESP', payload: { errors: [{ message: 'boom' }] } });

    expect(reload).not.toHaveBeenCalled();
    expect(getProgrammeChoice()).toBe(UUID);
  });
});
