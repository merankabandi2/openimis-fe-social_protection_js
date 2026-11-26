import React from 'react';
import {
  GetIconComponent, Helmet, withModulesManager, formatMessage, withTooltip, historyPush,
} from '@openimis/fe-core';
import { injectIntl } from 'react-intl';
import { styled } from '@mui/material/styles';
import { connect } from 'react-redux';
import { Fab } from '@mui/material';
import {
  RIGHT_PROGRAMME_CREATE,
  RIGHT_PROGRAMME_SEARCH,
  SOCIAL_PROTECTION_ROUTE_PROGRAMME,
} from '../constants';
import ProgrammeSearcher from '../components/ProgrammeSearcher';

const AddIcon = GetIconComponent('Add');

const StyledPage = styled('div')(({ theme }) => ({
  ...theme.page ?? {},
}));

const StyledFab = styled('div')(({ theme }) => ({
  ...theme.fab ?? {},
}));

function ProgrammesPage({
  intl, rights, modulesManager, history,
}) {
  const onAdd = () => historyPush(modulesManager, history, SOCIAL_PROTECTION_ROUTE_PROGRAMME);

  return (
    rights.includes(RIGHT_PROGRAMME_SEARCH) && (
    <StyledPage>
      <Helmet title={formatMessage(intl, 'socialProtection', 'programme.helmet')} />
      <ProgrammeSearcher rights={rights} />
      {rights.includes(RIGHT_PROGRAMME_CREATE)
        && withTooltip(
          <StyledFab>
            <Fab color="primary" onClick={onAdd}>
              <AddIcon />
            </Fab>
          </StyledFab>,
          formatMessage(intl, 'socialProtection', 'createButton.tooltip'),
        )}
    </StyledPage>
    )
  );
}

const mapStateToProps = (state) => ({
  rights: !!state.core && !!state.core.user && !!state.core.user.i_user ? state.core.user.i_user.rights : [],
});

export default withModulesManager(injectIntl(connect(mapStateToProps)(ProgrammesPage)));
