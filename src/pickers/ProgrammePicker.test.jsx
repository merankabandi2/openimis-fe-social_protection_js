/* eslint-disable import/no-extraneous-dependencies -- Vitest runs from the frontend assembly */
import React from 'react';
import { render, screen } from '@testing-library/react';
import {
  beforeEach, describe, expect, it, vi,
} from 'vitest';

const store = vi.hoisted(() => ({ rights: [] }));

vi.mock('@openimis/fe-core', () => ({
  useModulesManager: () => ({}),
  useTranslations: () => ({ formatMessage: (key) => key }),
  useGraphqlQuery: () => ({ isLoading: false, data: null, error: null }),
  Autocomplete: function Autocomplete({ readOnly }) {
    return <span>{readOnly ? 'read-only' : 'editable'}</span>;
  },
}));
vi.mock('react-redux', () => ({
  useSelector: (selector) => selector({ core: { user: { i_user: { rights: store.rights } } } }),
}));

const { RIGHT_BENEFIT_PLAN_SEARCH, RIGHT_PROGRAMME_SEARCH } = await import('../constants');
const { default: ProgrammePicker } = await import('./ProgrammePicker');

describe('ProgrammePicker', () => {
  beforeEach(() => { store.rights = []; });

  it('lists programmes with the programme search right', () => {
    store.rights = [RIGHT_PROGRAMME_SEARCH];
    render(<ProgrammePicker value={null} onChange={() => {}} />);

    expect(screen.getByText('editable')).toBeTruthy();
  });

  it('only shows its value without the programme search right', () => {
    store.rights = [RIGHT_BENEFIT_PLAN_SEARCH];
    render(<ProgrammePicker value={null} onChange={() => {}} />);

    expect(screen.getByText('read-only')).toBeTruthy();
  });
});
