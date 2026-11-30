/* eslint-disable import/no-extraneous-dependencies -- Vitest runs from the frontend assembly */
import React from 'react';
import { render, waitFor } from '@testing-library/react';
import {
  beforeEach, describe, expect, it, vi,
} from 'vitest';

const dispatch = vi.fn();
vi.mock('react-redux', () => ({ useDispatch: () => dispatch }));
vi.mock('@openimis/fe-core', () => ({ registerRequestHeaderProvider: vi.fn() }));
vi.mock('../actions', () => ({ fetchMyProgrammes: vi.fn(() => ({ type: 'FETCH_MY_PROGRAMMES' })) }));

const UUID_A = '0a1b2c3d-0000-4000-8000-000000000001';
const UUID_B = '0a1b2c3d-0000-4000-8000-000000000002';
const KEY = 'socialProtection.activeProgramme';

const reload = vi.fn();

const boot = async (memberships, stored) => {
  vi.resetModules();
  vi.stubGlobal('location', { reload });
  window.localStorage.clear();
  if (stored) window.localStorage.setItem(KEY, stored);
  dispatch.mockResolvedValue({ payload: { data: { myProgrammes: memberships } } });
  const { default: ProgrammeBoot } = await import('./ProgrammeBoot');
  render(<ProgrammeBoot />);
  await waitFor(() => expect(dispatch).toHaveBeenCalled());
  await new Promise((resolve) => { setTimeout(resolve, 0); });
};

const member = (uuid, isDefault = false) => ({ isDefault, programme: { uuid } });

describe('ProgrammeBoot', () => {
  beforeEach(() => {
    dispatch.mockReset();
    reload.mockClear();
  });

  it('applies the default programme and reloads once when nothing was stored', async () => {
    await boot([member(UUID_A), member(UUID_B, true)], null);

    expect(window.localStorage.getItem(KEY)).toBe(UUID_B);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('applies the only membership without asking', async () => {
    await boot([member(UUID_A)], null);

    expect(window.localStorage.getItem(KEY)).toBe(UUID_A);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('does not reload when the stored choice is still valid', async () => {
    await boot([member(UUID_A, true), member(UUID_B)], UUID_B);

    expect(reload).not.toHaveBeenCalled();
  });

  it('leaves the choice alone when the memberships could not be read', async () => {
    await boot(null, UUID_A);

    expect(window.localStorage.getItem(KEY)).toBe(UUID_A);
    expect(reload).not.toHaveBeenCalled();
  });
});
