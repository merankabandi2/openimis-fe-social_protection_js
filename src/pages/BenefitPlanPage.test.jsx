/* eslint-disable import/no-extraneous-dependencies -- Vitest runs from the frontend assembly */
import React from 'react';
import { IntlProvider } from 'react-intl';
import { Provider } from 'react-redux';
import { applyMiddleware, combineReducers, createStore } from 'redux';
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
  journalize: vi.fn(() => ({ type: 'JOURNALIZE' })),
  waitForMutation: vi.fn(),
  // The page's header actions, one button each.
  // Buttons stand in for editing the programme or the name of the plan, and for saving it.
  Form: function Form({
    actions, edited, onEditedChanged, save,
  }) {
    formProps.save = save;
    return (
      <>
        {actions.filter(Boolean).map((action) => (
          <button key={action.tooltip} type="button" onClick={action.doIt}>{action.tooltip}</button>
        ))}
        <button type="button" onClick={() => onEditedChanged({ ...edited, programme: { uuid: 'prog-2' } })}>
          pick programme
        </button>
        <button type="button" onClick={() => onEditedChanged({ ...edited, name: 'Renamed' })}>rename</button>
        <button type="button" onClick={() => save(edited)}>save</button>
      </>
    );
  },
}));

vi.mock('../actions', () => ({
  fetchBenefitPlan: vi.fn(() => ({ type: 'FETCH_BENEFIT_PLAN' })),
  deleteBenefitPlan: vi.fn(() => ({ type: 'DELETE_BENEFIT_PLAN' })),
  closeBenefitPlan: vi.fn(() => ({ type: 'CLOSE_BENEFIT_PLAN' })),
  updateBenefitPlan: vi.fn(() => ({ type: 'UPDATE_BENEFIT_PLAN' })),
  clearBenefitPlan: vi.fn(() => ({ type: 'CLEAR_BENEFIT_PLAN' })),
  createBenefitPlan: vi.fn(() => ({ type: 'CREATE_BENEFIT_PLAN' })),
  undoDeleteBenefitPlan: vi.fn(() => ({ type: 'UNDO_DELETE_BENEFIT_PLAN' })),
  setBenefitPlanProgramme: vi.fn(),
  // Same contract as the real one: the raw uuid of a programme value.
  programmeUuid: (programme) => programme?.uuid ?? null,
}));

vi.mock('../reducer', () => ({ ACTION_TYPE: {} }));
vi.mock('../util/programme-errors', () => ({
  isFailedOutcome: (outcome) => outcome?.status === 1,
  programmeErrorTranslationId: () => null,
  programmeFailureAlert: vi.fn(() => ({ type: 'FAILURE_ALERT' })),
}));
vi.mock('../components/BenefitPlanHeadPanel', () => ({ default: () => null }));
vi.mock('../components/BenefitPlanTabPanel', () => ({ default: () => null }));
vi.mock('../components/BenefitPlanEligibilityCriteriaPanel', () => ({ default: () => null }));

const { coreConfirm } = await import('@openimis/fe-core');
const { programmeFailureAlert } = await import('../util/programme-errors');
const actions = await import('../actions');
const { default: BenefitPlanPage } = await import('./BenefitPlanPage');

const PLAN = {
  id: 'plan-1', code: 'P1', name: 'Plan 1', isDeleted: false, programme: { uuid: 'prog-1' },
};

const thunk = ({ dispatch, getState }) => (next) => (action) => (
  typeof action === 'function' ? action(dispatch, getState) : next(action));

const renderPage = () => {
  const store = createStore(
    combineReducers({
      core: (state = { user: { i_user: { rights: [] } } }) => state,
      socialProtection: (state = { benefitPlan: PLAN, submittingMutation: false }) => state,
    }),
    applyMiddleware(thunk),
  );
  render(
    <IntlProvider locale="en">
      <Provider store={store}>
        <BenefitPlanPage
          match={{ params: { benefit_plan_uuid: 'plan-1' } }}
          modulesManager={{ getRef: () => null }}
          history={{ goBack: vi.fn(), replace: vi.fn() }}
        />
      </Provider>
    </IntlProvider>,
  );
};

const confirmOwnDialog = () => act(() => coreConfirm.mock.calls.at(-1)?.[2]?.onConfirm?.());

describe('BenefitPlanPage header actions', () => {
  it.each([
    ['deleteButtonTooltip', 'deleteBenefitPlan'],
    ['stopButtonTooltip', 'closeBenefitPlan'],
  ])('%s runs %s once when its dialog is confirmed', (tooltip, action) => {
    renderPage();

    fireEvent.click(screen.getByText(tooltip));
    expect(actions[action]).not.toHaveBeenCalled();
    confirmOwnDialog();

    expect(actions[action]).toHaveBeenCalledTimes(1);
    expect(actions[action].mock.calls[0][0]).toEqual(PLAN);
  });
});

describe('BenefitPlanPage programme change', () => {
  const click = async (text) => act(async () => { fireEvent.click(screen.getByText(text)); });

  beforeEach(() => {
    actions.setBenefitPlanProgramme.mockReset();
    actions.updateBenefitPlan.mockClear();
    actions.fetchBenefitPlan.mockClear();
    programmeFailureAlert.mockClear();
  });

  // fe-core's Form runs `this.setState({ saving: true }, this.props.save(data))`: what `save`
  // returns becomes the state callback, and React refuses anything that is not a function.
  it('gives the Form a save that returns nothing', async () => {
    renderPage();

    let returned;
    await act(async () => { returned = formProps.save({}); });

    expect(returned).toBeUndefined();
  });

  it('moves the plan through setBenefitPlanProgramme and sends no update when only the programme changed', async () => {
    actions.setBenefitPlanProgramme.mockReturnValue(async () => ({ status: 2 }));
    renderPage();

    await click('pick programme');
    await click('save');

    expect(actions.setBenefitPlanProgramme).toHaveBeenCalledWith(
      'plan-1',
      'prog-2',
      'programme.setBenefitPlanProgramme.mutationLabel',
    );
    expect(actions.updateBenefitPlan).not.toHaveBeenCalled();
    expect(actions.fetchBenefitPlan).toHaveBeenCalledTimes(2);
  });

  it('also updates the plan when other fields changed', async () => {
    actions.setBenefitPlanProgramme.mockReturnValue(async () => ({ status: 2 }));
    renderPage();

    await click('pick programme');
    await click('rename');
    await click('save');

    expect(actions.setBenefitPlanProgramme).toHaveBeenCalledTimes(1);
    expect(actions.updateBenefitPlan).toHaveBeenCalledTimes(1);
    expect(actions.updateBenefitPlan.mock.calls[0][0]).toMatchObject({ name: 'Renamed' });
  });

  it('saves nothing and alerts the reason when the programme change is refused', async () => {
    const outcome = { status: 1, error: 'social_protection.programme.change_requires_superuser' };
    actions.setBenefitPlanProgramme.mockReturnValue(async () => outcome);
    renderPage();

    await click('pick programme');
    await click('rename');
    await click('save');

    expect(programmeFailureAlert).toHaveBeenCalledWith(expect.any(Function), outcome);
    expect(actions.updateBenefitPlan).not.toHaveBeenCalled();
  });

  it('does not touch the programme when it did not change', async () => {
    renderPage();

    await click('rename');
    await click('save');

    expect(actions.setBenefitPlanProgramme).not.toHaveBeenCalled();
    expect(actions.updateBenefitPlan).toHaveBeenCalledTimes(1);
  });
});
