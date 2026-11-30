import React, { useEffect, useMemo, useRef } from 'react';
import { injectIntl } from 'react-intl';
import { TextInput, GRID_RESPONSIVE_STANDARD } from '@openimis/fe-core';
import { Grid } from '@mui/material';
import { styled } from '@mui/material/styles';
import _debounce from 'lodash/debounce';
import { CONTAINS_LOOKUP, DEFAULT_DEBOUNCE_TIME, EMPTY_STRING } from '../constants';
import { defaultFilterStyles } from '../util/styles';

const StyledGrid = styled(Grid)(({ theme }) => ({
  ...defaultFilterStyles(theme).form,
  width: '100%',
  maxWidth: '100%',
  boxSizing: 'border-box',
}));

const StyledGridItem = styled(Grid)(({ theme }) => ({
  ...defaultFilterStyles(theme).item,
  minWidth: 0,
  boxSizing: 'border-box',
}));

function ProgrammeFilter({ filters, onChangeFilters }) {
  // One debounced callback for the component's life, so that every keystroke shares one timer.
  const onChangeFiltersRef = useRef(onChangeFilters);
  onChangeFiltersRef.current = onChangeFilters;
  const debouncedOnChangeFilters = useMemo(
    () => _debounce((changes) => onChangeFiltersRef.current(changes), DEFAULT_DEBOUNCE_TIME),
    [],
  );
  useEffect(() => () => debouncedOnChangeFilters.cancel(), [debouncedOnChangeFilters]);

  const filterTextFieldValue = (filterName) => filters?.[filterName]?.value ?? EMPTY_STRING;

  const onChangeStringFilter = (filterName) => (value) => debouncedOnChangeFilters([
    {
      id: filterName,
      value,
      filter: `${filterName}_${CONTAINS_LOOKUP}: "${value}"`,
    },
  ]);

  return (
    <Grid size={12}>
      <StyledGrid container>
        <StyledGridItem size={GRID_RESPONSIVE_STANDARD}>
          <TextInput
            module="socialProtection"
            label="programme.code"
            value={filterTextFieldValue('code')}
            onChange={onChangeStringFilter('code')}
          />
        </StyledGridItem>
        <StyledGridItem size={GRID_RESPONSIVE_STANDARD}>
          <TextInput
            module="socialProtection"
            label="programme.name"
            value={filterTextFieldValue('name')}
            onChange={onChangeStringFilter('name')}
          />
        </StyledGridItem>
      </StyledGrid>
    </Grid>
  );
}

export default injectIntl(ProgrammeFilter);
