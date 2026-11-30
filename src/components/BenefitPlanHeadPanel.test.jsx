/* eslint-disable import/no-extraneous-dependencies -- Vitest runs from the frontend assembly */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders, makeStore, screen } from '@openimis/fe-core/testing';

// The fe-core barrel cannot be loaded from a test: stub only the exports this panel
// reaches. Published components report the props they were given.
vi.mock('@openimis/fe-core', async () => {
  const ReactActual = (await import('react')).default;

  class FormPanel extends ReactActual.Component {
    updateAttribute = () => {};

    componentDidMount() {}

    componentDidUpdate() {}
  }
  const input = () => null;

  return {
    FormPanel,
    formatMessage: (intl, module, id) => `${module}.${id}`,
    NumberInput: input,
    TextInput: input,
    TextAreaInput: input,
    ValidatedTextInput: input,
    ValidatedTextAreaInput: input,
    PublishedComponent: ({ pubRef, entityType, entityId }) => ReactActual.createElement('div', {
      'data-testid': pubRef,
      'data-entity-type': entityType ?? '',
      'data-entity-id': entityId ?? '',
    }),
    withModulesManager: (component) => component,
  };
});
vi.mock('../pickers/BenefitPlanTypePicker', () => ({ default: () => null }));
vi.mock('../pickers/ProgrammePicker', () => ({ default: () => null }));
vi.mock('../util/programme-context', () => ({ getActiveProgramme: vi.fn(() => null) }));

const { BenefitPlanHeadPanel } = await import('./BenefitPlanHeadPanel');

const store = () => makeStore({ reducers: { socialProtection: (state = {}) => state } });

describe('BenefitPlanHeadPanel', () => {
  // OP-3279: a programme with a pending task cannot be updated until the task is resolved.
  it('shows the pending tasks of the programme', () => {
    renderWithProviders(
      <BenefitPlanHeadPanel edited={{ id: 'programme-uuid' }} rights={[]} />,
      { store: store() },
    );

    const count = screen.getByTestId('tasksManagement.PendingTaskCount');
    expect(count.dataset.entityType).toBe('social_protection.benefitplan');
    expect(count.dataset.entityId).toBe('programme-uuid');
  });
});

describe('BenefitPlanHeadPanel programme prefill', () => {
  const UUID = '0a1b2c3d-0000-4000-8000-000000000001';
  const programme = {
    id: 'enc', uuid: UUID, code: 'MER', name: 'Merankabandi', description: 'ignored',
  };

  const mount = async (props) => {
    const onEditedChanged = vi.fn();
    const { getActiveProgramme } = await import('../util/programme-context');
    getActiveProgramme.mockReturnValue(props.active ?? null);
    renderWithProviders(
      <BenefitPlanHeadPanel
        edited={props.edited}
        rights={[]}
        readOnly={props.readOnly}
        myProgrammes={props.myProgrammes ?? [{ programme }]}
        onEditedChanged={onEditedChanged}
      />,
      { store: store() },
    );
    return onEditedChanged;
  };

  it('starts a new benefit plan in the active programme', async () => {
    const onEditedChanged = await mount({ active: UUID, edited: {} });

    expect(onEditedChanged).toHaveBeenCalledTimes(1);
    expect(onEditedChanged).toHaveBeenCalledWith({
      programme: {
        id: 'enc', uuid: UUID, code: 'MER', name: 'Merankabandi',
      },
    });
  });

  it.each([
    ['an existing benefit plan', { active: UUID, edited: { id: 'plan-1' } }],
    ['no active programme', { active: null, edited: {} }],
    ['a programme chosen or cleared already', { active: UUID, edited: { programme: null } }],
    ['an active programme the user is not a member of', { active: UUID, edited: {}, myProgrammes: [] }],
    ['a read-only form', { active: UUID, edited: {}, readOnly: true }],
  ])('leaves the programme alone for %s', async (_, props) => {
    const onEditedChanged = await mount(props);

    expect(onEditedChanged).not.toHaveBeenCalled();
  });
});
