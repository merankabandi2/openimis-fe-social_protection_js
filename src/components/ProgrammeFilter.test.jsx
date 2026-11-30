/* eslint-disable import/no-extraneous-dependencies -- Vitest runs from the frontend assembly */
import React from 'react';
import { act, fireEvent, render } from '@testing-library/react';
import {
  afterEach, beforeEach, describe, expect, it, vi,
} from 'vitest';

vi.mock('@openimis/fe-core', () => ({
  TextInput: function TextInput({ label, value, onChange }) {
    return <input aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} />;
  },
  GRID_RESPONSIVE_STANDARD: 3,
}));
vi.mock('react-intl', () => ({ injectIntl: (component) => component }));

const { default: ProgrammeFilter } = await import('./ProgrammeFilter');
const { DEFAULT_DEBOUNCE_TIME } = await import('../constants');

describe('ProgrammeFilter', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('sends one search with the final value when typing re-renders the filter', () => {
    const onChangeFilters = vi.fn();
    const view = render(<ProgrammeFilter filters={{}} onChangeFilters={onChangeFilters} />);
    const type = (value) => {
      fireEvent.change(view.getByLabelText('programme.name'), { target: { value } });
      view.rerender(<ProgrammeFilter filters={{ name: { value } }} onChangeFilters={onChangeFilters} />);
    };

    type('Mer');
    type('Meran');
    act(() => vi.advanceTimersByTime(DEFAULT_DEBOUNCE_TIME));

    expect(onChangeFilters).toHaveBeenCalledTimes(1);
    expect(onChangeFilters.mock.calls[0][0]).toEqual([
      { id: 'name', value: 'Meran', filter: 'name_Icontains: "Meran"' },
    ]);
  });
});
