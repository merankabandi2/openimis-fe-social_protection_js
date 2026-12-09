/* eslint-disable import/no-extraneous-dependencies -- Vitest runs from the frontend assembly */
import React from 'react';
import {
  act, fireEvent, render, screen,
} from '@testing-library/react';
import {
  beforeEach, describe, expect, it, vi,
} from 'vitest';

const formProps = vi.hoisted(() => ({}));

vi.mock('@openimis/fe-core', () => ({
  GetIconComponent: (name) => function Icon() { return <span>{name}</span>; },
  formatMessage: (intl, module, key) => key,
  formatMessageWithValues: (intl, module, key) => key,
  withModulesManager: (component) => component,
  withHistory: (component) => component,
  coreConfirm: vi.fn(() => ({ type: 'CORE_CONFIRM' })),
  // The page's header actions and the save button, one button each.
  Form: function Form({
    actions, save, canSave, edited, onEditedChanged,
  }) {
    formProps.save = save;
    return (
      <>
        <button type="button" onClick={() => onEditedChanged({ ...edited, name: 'Renamed' })}>rename</button>
        {actions.filter(Boolean).map((action) => (
          <button key={action.tooltip} type="button" onClick={action.doIt}>{action.tooltip}</button>
        ))}
        <button type="button" disabled={!canSave()} onClick={() => save(edited)}>save</button>
      </>
    );
  },
}));
vi.mock('react-intl', () => ({ injectIntl: (component) => component }));
vi.mock('../actions', () => ({
  fetchProgramme: vi.fn(),
  clearProgramme: vi.fn(),
  createProgramme: vi.fn(),
  updateProgramme: vi.fn(),
  deleteProgramme: vi.fn(),
}));
vi.mock('../components/ProgrammeHeadPanel', () => ({ default: () => null }));
vi.mock('../components/ProgrammeMembersPanel', () => ({ default: () => null }));

const { coreConfirm } = await import('@openimis/fe-core');
const {
  RIGHT_PROGRAMME_CREATE, RIGHT_PROGRAMME_DELETE, RIGHT_PROGRAMME_MEMBERS, RIGHT_PROGRAMME_SEARCH, RIGHT_PROGRAMME_UPDATE,
} = await import('../constants');
const { ProgrammePage } = await import('./ProgrammePage');

const PROGRAMME = {
  id: 'prog-1', code: 'P1', name: 'Programme 1', isDeleted: false,
};

const renderPage = (extra = {}) => {
  const props = {
    intl: {},
    rights: [RIGHT_PROGRAMME_SEARCH, RIGHT_PROGRAMME_UPDATE, RIGHT_PROGRAMME_DELETE],
    history: { goBack: vi.fn(), replace: vi.fn() },
    modulesManager: { getRef: () => 'programmes/programme' },
    programmeUuid: 'prog-1',
    programme: PROGRAMME,
    fetchProgramme: vi.fn(),
    clearProgramme: vi.fn(),
    createProgramme: vi.fn(),
    updateProgramme: vi.fn(),
    deleteProgramme: vi.fn().mockResolvedValue({ status: 2 }),
    showFailure: vi.fn(),
    coreConfirm,
    ...extra,
  };
  render(<ProgrammePage {...props} />);
  return props;
};

describe('ProgrammePage', () => {
  beforeEach(() => coreConfirm.mockClear());

  it('deletes the programme once the dialog is confirmed, then goes back', async () => {
    const props = renderPage();

    fireEvent.click(screen.getByText('programme.deleteButtonTooltip'));
    expect(props.deleteProgramme).not.toHaveBeenCalled();
    await act(() => coreConfirm.mock.calls.at(-1)[2].onConfirm());

    expect(props.deleteProgramme).toHaveBeenCalledTimes(1);
    expect(props.deleteProgramme.mock.calls[0][0]).toEqual(PROGRAMME);
    expect(props.history.goBack).toHaveBeenCalledTimes(1);
  });

  it('alerts the reason and stays on the page when the deletion is refused', async () => {
    const outcome = { status: 1, error: 'social_protection.validation.programme.has_benefit_plans' };
    const props = renderPage({ deleteProgramme: vi.fn().mockResolvedValue(outcome) });

    fireEvent.click(screen.getByText('programme.deleteButtonTooltip'));
    await act(() => coreConfirm.mock.calls.at(-1)[2].onConfirm());

    expect(props.showFailure).toHaveBeenCalledWith(expect.any(Function), outcome);
    expect(props.history.goBack).not.toHaveBeenCalled();
  });

  it('shows no delete action without the delete right', () => {
    renderPage({ rights: [RIGHT_PROGRAMME_SEARCH, RIGHT_PROGRAMME_UPDATE] });

    expect(screen.queryByText('programme.deleteButtonTooltip')).toBeNull();
  });

  // fe-core's Form runs `this.setState({ saving: true }, this.props.save(data))`: what `save`
  // returns becomes the state callback, and React refuses anything that is not a function.
  it('gives the Form a save that returns nothing', async () => {
    renderPage({ updateProgramme: vi.fn().mockResolvedValue({ status: 2 }) });

    let returned;
    await act(async () => { returned = formProps.save(PROGRAMME); });

    expect(returned).toBeUndefined();
  });

  it('renders nothing without a programme right', () => {
    renderPage({ rights: [] });

    expect(screen.queryByText('save')).toBeNull();
  });

  it('renders nothing for an existing programme without the search right', () => {
    renderPage({ rights: [RIGHT_PROGRAMME_UPDATE, RIGHT_PROGRAMME_MEMBERS] });

    expect(screen.queryByText('save')).toBeNull();
  });

  it('saves a changed programme with the update right', () => {
    renderPage({ rights: [RIGHT_PROGRAMME_SEARCH, RIGHT_PROGRAMME_UPDATE] });
    fireEvent.click(screen.getByText('rename'));

    expect(screen.getByText('save').disabled).toBe(false);
  });

  it('opens an existing programme with the members right but cannot save it', () => {
    renderPage({ rights: [RIGHT_PROGRAMME_SEARCH, RIGHT_PROGRAMME_MEMBERS] });
    fireEvent.click(screen.getByText('rename'));

    expect(screen.getByText('save').disabled).toBe(true);
  });

  it('opens a new programme with the create right only', () => {
    renderPage({ rights: [RIGHT_PROGRAMME_CREATE], programmeUuid: undefined, programme: {} });

    expect(screen.getByText('save')).toBeTruthy();
  });

  it('renders nothing for a new programme without the create right', () => {
    renderPage({
      rights: [RIGHT_PROGRAMME_SEARCH, RIGHT_PROGRAMME_UPDATE], programmeUuid: undefined, programme: {},
    });

    expect(screen.queryByText('save')).toBeNull();
  });
});
