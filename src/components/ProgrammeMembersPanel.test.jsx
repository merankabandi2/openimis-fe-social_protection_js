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
  GetIconComponent: (name) => function Icon() { return <span>{name}</span>; },
  formatMessage: (intl, module, key) => key,
  formatMessageWithValues: (intl, module, key) => key,
  decodeId: (id) => `decoded-${id}`,
  PublishedComponent: () => null,
  // One row per member, each cell from the panel's formatters.
  Table: function Table({ items, itemFormatters }) {
    return (
      <table>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>{itemFormatters.map((format, i) => <td key={i}>{format(item)}</td>)}</tr>
          ))}
        </tbody>
      </table>
    );
  },
}));
vi.mock('react-intl', () => ({ injectIntl: (component) => component }));
vi.mock('../actions', () => ({
  addProgrammeMembers: vi.fn(),
  fetchProgrammeMembers: vi.fn(() => ({ type: 'FETCH_MEMBERS' })),
  removeProgrammeMembers: vi.fn(),
}));
vi.mock('../util/programme-errors', () => ({
  isFailedOutcome: (outcome) => outcome?.status === 1,
  programmeFailureAlert: vi.fn((translate, outcome) => ({ type: 'FAILURE_ALERT', outcome })),
}));

const actions = await import('../actions');
const { ProgrammeMembersPanel } = await import('./ProgrammeMembersPanel');
const { RIGHT_PROGRAMME_MEMBERS, RIGHT_PROGRAMME_UPDATE } = await import('../constants');

const MEMBER = {
  id: 'm1', userId: 'user-1', username: 'jdoe', lastName: 'Doe', otherNames: 'John', isDefault: true,
};

const dispatched = [];
const thunk = ({ dispatch, getState }) => (next) => (action) => {
  dispatched.push(action);
  return typeof action === 'function' ? action(dispatch, getState) : next(action);
};

const renderPanel = (rights = [RIGHT_PROGRAMME_MEMBERS]) => {
  const store = createStore(
    combineReducers({
      socialProtection: (state = {
        programmeMembers: [MEMBER], programmeMembersTotalCount: 1,
      }) => state,
    }),
    applyMiddleware(thunk),
  );
  render(
    <Provider store={store}>
      <ProgrammeMembersPanel intl={{}} edited={{ id: 'prog-1', name: 'P' }} rights={rights} />
    </Provider>,
  );
};

describe('ProgrammeMembersPanel', () => {
  beforeEach(() => {
    dispatched.length = 0;
    vi.clearAllMocks();
  });

  it('loads the members of the programme', () => {
    renderPanel();

    expect(actions.fetchProgrammeMembers).toHaveBeenCalledWith('prog-1', ['first: 10', 'offset: 0']);
    expect(screen.getByText('jdoe')).toBeTruthy();
    expect(screen.getByText('Doe John')).toBeTruthy();
  });

  it('neither loads nor shows the members without the members right', () => {
    renderPanel([RIGHT_PROGRAMME_UPDATE]);

    expect(actions.fetchProgrammeMembers).not.toHaveBeenCalled();
    expect(screen.queryByText('jdoe')).toBeNull();
  });

  it('removes a member by user id, then reloads the list', async () => {
    actions.removeProgrammeMembers.mockReturnValue(async () => ({ status: 2 }));
    renderPanel();
    actions.fetchProgrammeMembers.mockClear();

    await act(async () => { fireEvent.click(screen.getByText('Delete').closest('button')); });

    expect(actions.removeProgrammeMembers).toHaveBeenCalledWith(
      'prog-1',
      ['user-1'],
      'programme.members.remove.mutationLabel',
    );
    expect(actions.fetchProgrammeMembers).toHaveBeenCalledTimes(1);
  });

  it('alerts the reason and does not reload when the removal is refused', async () => {
    const outcome = { status: 1, error: 'social_protection.programme.not_found' };
    actions.removeProgrammeMembers.mockReturnValue(async () => outcome);
    renderPanel();
    actions.fetchProgrammeMembers.mockClear();

    await act(async () => { fireEvent.click(screen.getByText('Delete').closest('button')); });

    expect(dispatched).toContainEqual({ type: 'FAILURE_ALERT', outcome });
    expect(actions.fetchProgrammeMembers).not.toHaveBeenCalled();
  });
});
