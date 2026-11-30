/* eslint-disable import/no-extraneous-dependencies -- Vitest runs from the frontend assembly */
import React from 'react';
import { Provider } from 'react-redux';
import { applyMiddleware, combineReducers, createStore } from 'redux';
import {
  act, fireEvent, render, screen,
} from '@testing-library/react';
import {
  beforeEach, describe, expect, it, vi,
} from 'vitest';

vi.mock('@openimis/fe-core', () => ({
  registerRequestHeaderProvider: vi.fn(),
  GetIconComponent: (name) => function Icon() { return <span>{name}</span>; },
  useModulesManager: () => ({}),
  useTranslations: () => ({
    formatMessage: (key) => key,
    formatMessageWithValues: (key) => key,
  }),
}));
vi.mock('../actions', () => ({
  fetchMyProgrammes: vi.fn(() => ({ type: 'FETCH_MY_PROGRAMMES' })),
  setMyDefaultProgramme: vi.fn(),
}));
vi.mock('../util/programme-errors', () => ({
  isFailedOutcome: (outcome) => outcome?.status === 1,
  programmeFailureAlert: vi.fn((translate, outcome) => ({ type: 'FAILURE_ALERT', outcome })),
}));

const actions = await import('../actions');
const { default: ProgrammeSwitcher } = await import('./ProgrammeSwitcher');
const { setProgrammeChoice } = await import('../util/programme-context');

const UUID_A = '0a1b2c3d-0000-4000-8000-000000000001';
const UUID_B = '0a1b2c3d-0000-4000-8000-000000000002';
const A = { isDefault: true, programme: { uuid: UUID_A, name: 'Merankabandi' } };
const B = { isDefault: false, programme: { uuid: UUID_B, name: 'IMIGAMBI' } };

const dispatched = [];
const thunk = ({ dispatch, getState }) => (next) => (action) => {
  dispatched.push(action);
  return typeof action === 'function' ? action(dispatch, getState) : next(action);
};

const renderSwitcher = (myProgrammes) => {
  const store = createStore(
    combineReducers({ socialProtection: (state = { myProgrammes }) => state }),
    applyMiddleware(thunk),
  );
  render(<Provider store={store}><ProgrammeSwitcher /></Provider>);
};

describe('ProgrammeSwitcher', () => {
  const reload = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('location', { reload });
    reload.mockClear();
    dispatched.length = 0;
    setProgrammeChoice(UUID_A);
  });

  it('shows nothing without membership', () => {
    renderSwitcher([]);

    expect(screen.queryByRole('button')).toBeNull();
  });

  it('offers all programmes for a single membership', () => {
    renderSwitcher([A]);

    expect(screen.getByRole('button').textContent).toContain('Merankabandi');
    fireEvent.click(screen.getByRole('button'));
    fireEvent.click(screen.getByText('programme.switcher.all'));

    expect(window.localStorage.getItem('socialProtection.activeProgramme')).toBe('all');
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('shows the active programme on the button for several memberships', () => {
    renderSwitcher([A, B]);

    expect(screen.getByRole('button').textContent).toContain('Merankabandi');
  });

  it('stores another programme and reloads when it is chosen', () => {
    renderSwitcher([A, B]);

    fireEvent.click(screen.getByRole('button'));
    fireEvent.click(screen.getByText('IMIGAMBI'));

    expect(window.localStorage.getItem('socialProtection.activeProgramme')).toBe(UUID_B);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('does not reload when the active programme is chosen again', () => {
    renderSwitcher([A, B]);

    fireEvent.click(screen.getByRole('button'));
    fireEvent.click(screen.getAllByText(/Merankabandi/)[1]);

    expect(reload).not.toHaveBeenCalled();
  });

  it('offers all programmes, which sends no header', () => {
    renderSwitcher([A, B]);

    fireEvent.click(screen.getByRole('button'));
    fireEvent.click(screen.getByText('programme.switcher.all'));

    expect(window.localStorage.getItem('socialProtection.activeProgramme')).toBe('all');
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('makes a non-default programme the default and refreshes the memberships', async () => {
    setProgrammeChoice(UUID_B);
    actions.setMyDefaultProgramme.mockReturnValue(async () => ({ status: 2 }));
    renderSwitcher([A, B]);

    fireEvent.click(screen.getByRole('button'));
    await act(async () => { fireEvent.click(screen.getByText('programme.switcher.makeDefault')); });

    expect(actions.setMyDefaultProgramme).toHaveBeenCalledWith(UUID_B, 'programme.setDefault.mutationLabel');
    expect(actions.fetchMyProgrammes).toHaveBeenCalled();
  });

  it('alerts the reason when making the default is refused', async () => {
    const outcome = { status: 1, error: 'social_protection.programme.not_a_member' };
    setProgrammeChoice(UUID_B);
    actions.setMyDefaultProgramme.mockReturnValue(async () => outcome);
    renderSwitcher([A, B]);

    fireEvent.click(screen.getByRole('button'));
    await act(async () => { fireEvent.click(screen.getByText('programme.switcher.makeDefault')); });

    expect(dispatched).toContainEqual({ type: 'FAILURE_ALERT', outcome });
  });
});
