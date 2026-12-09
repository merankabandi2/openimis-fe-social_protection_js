import React from 'react';
import { Grid } from '@mui/material';
import { styled } from '@mui/material/styles';
import {
  withModulesManager,
  FormPanel,
  TextInput,
  TextAreaInput,
} from '@openimis/fe-core';
import { injectIntl } from 'react-intl';
import {
  DESCRIPTION_MAX_LENGTH,
  PROGRAMME_MAX_CODE_LENGTH,
  PROGRAMME_MAX_NAME_LENGTH,
  RIGHT_PROGRAMME_UPDATE,
} from '../constants';

const StyledGrid = styled(Grid)(({ theme }) => ({
  ...theme.paper?.item ?? {},
}));

const StyledGridItem = styled(Grid)(({ theme }) => ({
  ...theme.paper?.item ?? {},
}));

class ProgrammeHeadPanel extends FormPanel {
  render() {
    const { edited, rights = [] } = this.props;
    const readOnly = !!edited?.isDeleted || (!!edited?.id && !rights.includes(RIGHT_PROGRAMME_UPDATE));
    const programme = { ...edited };

    return (
      <StyledGrid container>
        <StyledGridItem size={3}>
          <TextInput
            module="socialProtection"
            label="programme.code"
            required
            readOnly={readOnly}
            onChange={(v) => this.updateAttribute('code', v)}
            value={programme.code ?? ''}
            inputProps={{ maxLength: PROGRAMME_MAX_CODE_LENGTH }}
          />
        </StyledGridItem>
        <StyledGridItem size={3}>
          <TextInput
            module="socialProtection"
            label="programme.name"
            required
            readOnly={readOnly}
            onChange={(v) => this.updateAttribute('name', v)}
            value={programme.name ?? ''}
            inputProps={{ maxLength: PROGRAMME_MAX_NAME_LENGTH }}
          />
        </StyledGridItem>
        <StyledGridItem size={6}>
          <TextAreaInput
            module="socialProtection"
            label="programme.description"
            readOnly={readOnly}
            inputProps={{ maxLength: DESCRIPTION_MAX_LENGTH }}
            value={programme.description ?? ''}
            onChange={(v) => this.updateAttribute('description', v)}
          />
        </StyledGridItem>
      </StyledGrid>
    );
  }
}

export { ProgrammeHeadPanel };
export default withModulesManager(injectIntl(ProgrammeHeadPanel));
