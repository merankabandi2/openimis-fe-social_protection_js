/* eslint-disable import/no-extraneous-dependencies -- Vitest runs from the frontend assembly */
import React from 'react';
import {
  act, fireEvent, render, screen,
} from '@testing-library/react';
import {
  describe, expect, it, vi,
} from 'vitest';

vi.mock('@openimis/fe-core', () => ({
  GetIconComponent: (name) => function Icon() { return <span>{name}</span>; },
  formatMessage: (intl, module, key) => key,
  formatMessageWithValues: (intl, module, key) => key,
  withModulesManager: (component) => component,
  withHistory: (component) => component,
  historyPush: vi.fn(),
  coreConfirm: vi.fn(() => ({ type: 'CORE_CONFIRM' })),
  // One row per item, each cell from the searcher's formatters.
  Searcher: function Searcher({ items, itemFormatters }) {
    return (
      <table>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} data-testid={`row-${item.id}`}>
              {itemFormatters().map((format, i) => <td key={i}>{format(item)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    );
  },
}));
vi.mock('react-intl', () => ({ injectIntl: (component) => component }));
vi.mock('../actions', () => ({ deleteProgramme: vi.fn(), fetchProgrammes: vi.fn() }));
vi.mock('./ProgrammeFilter', () => ({ default: () => null }));

const { ProgrammeSearcher } = await import('./ProgrammeSearcher');
const { RIGHT_PROGRAMME_DELETE } = await import('../constants');

const FIRST = { id: 'prog-1', code: 'P1', name: 'Programme 1' };
const SECOND = { id: 'prog-2', code: 'P2', name: 'Programme 2' };

const renderSearcher = (deleteProgramme) => {
  const props = {
    intl: {},
    modulesManager: { getRef: () => 'programmes/programme' },
    history: {},
    rights: [RIGHT_PROGRAMME_DELETE],
    programmes: [FIRST, SECOND],
    fetchProgrammes: vi.fn(),
    deleteProgramme,
    showFailure: vi.fn(),
    coreConfirm: vi.fn(),
  };
  render(<ProgrammeSearcher {...props} />);
  return props;
};

const deleteRow = async (props, id) => {
  fireEvent.click(screen.getByTestId(`row-${id}`).querySelector('button'));
  await act(() => props.coreConfirm.mock.calls.at(-1)[2].onConfirm());
};

describe('ProgrammeSearcher deletion', () => {
  it('deletes only after the confirmation dialog is accepted and hides the row', async () => {
    const props = renderSearcher(vi.fn().mockResolvedValue({ status: 2 }));

    fireEvent.click(screen.getByTestId('row-prog-1').querySelector('button'));
    expect(props.deleteProgramme).not.toHaveBeenCalled();
    await act(() => props.coreConfirm.mock.calls.at(-1)[2].onConfirm());

    expect(props.deleteProgramme).toHaveBeenCalledTimes(1);
    expect(props.deleteProgramme.mock.calls[0][0]).toEqual(FIRST);
    expect(screen.queryByTestId('row-prog-1')).toBeNull();
    expect(screen.getByTestId('row-prog-2')).toBeTruthy();
  });

  it('shows the row again and alerts the reason when the deletion is refused', async () => {
    const outcome = { status: 1, error: 'social_protection.validation.programme.has_benefit_plans' };
    const props = renderSearcher(vi.fn().mockResolvedValue(outcome));

    await deleteRow(props, 'prog-1');

    expect(screen.getByTestId('row-prog-1')).toBeTruthy();
    expect(props.showFailure).toHaveBeenCalledWith(expect.any(Function), outcome);
  });
});
