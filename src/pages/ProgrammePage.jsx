import React, { useEffect, useState } from 'react';
import {
  Form,
  withHistory,
  formatMessage,
  formatMessageWithValues,
  coreConfirm,
  withModulesManager,
  GetIconComponent,
} from '@openimis/fe-core';
import { injectIntl } from 'react-intl';
import { bindActionCreators } from 'redux';
import { connect } from 'react-redux';
import _ from 'lodash';
import { styled } from '@mui/material/styles';
import {
  RIGHT_PROGRAMME_CREATE,
  RIGHT_PROGRAMME_DELETE,
  RIGHT_PROGRAMME_MEMBERS,
  RIGHT_PROGRAMME_SEARCH,
  RIGHT_PROGRAMME_UPDATE,
  SOCIAL_PROTECTION_ROUTE_PROGRAMME,
} from '../constants';
import {
  fetchProgramme, clearProgramme, createProgramme, updateProgramme, deleteProgramme,
} from '../actions';
import { isFailedOutcome, programmeFailureAlert } from '../util/programme-errors';
import ProgrammeHeadPanel from '../components/ProgrammeHeadPanel';
import ProgrammeMembersPanel from '../components/ProgrammeMembersPanel';

const DeleteIcon = GetIconComponent('Delete');

const StyledPage = styled('div')(({ theme }) => ({
  ...theme.page ?? {},
}));

const titleParams = (programme) => ({ code: programme?.code, name: programme?.name });

function ProgrammePage({
  intl,
  rights,
  history,
  programmeUuid,
  programme,
  fetchProgramme,
  clearProgramme,
  createProgramme,
  updateProgramme,
  deleteProgramme,
  showFailure,
  coreConfirm,
  modulesManager,
}) {
  const [editedProgramme, setEditedProgramme] = useState({});
  const [reset, setReset] = useState(() => false);

  const translate = (id) => formatMessage(intl, 'socialProtection', id);

  useEffect(() => {
    if (programmeUuid) {
      fetchProgramme([`id: "${programmeUuid}"`]);
    }
  }, [programmeUuid]);

  useEffect(() => {
    setEditedProgramme(programme);
    if (!programmeUuid && programme?.id) {
      const routeRef = modulesManager.getRef(SOCIAL_PROTECTION_ROUTE_PROGRAMME);
      history.replace(`/${routeRef}/${programme.id}`);
      setReset(true);
    }
  }, [programme]);

  useEffect(() => () => clearProgramme(), []);

  const back = () => history.goBack();

  // A new programme needs the create right; an existing one is read with the search right
  // and opened with any right that acts on it.
  const canOpen = programmeUuid
    ? rights.includes(RIGHT_PROGRAMME_SEARCH)
      && [RIGHT_PROGRAMME_UPDATE, RIGHT_PROGRAMME_DELETE, RIGHT_PROGRAMME_MEMBERS].some((r) => rights.includes(r))
    : rights.includes(RIGHT_PROGRAMME_CREATE);
  const canEdit = rights.includes(programmeUuid ? RIGHT_PROGRAMME_UPDATE : RIGHT_PROGRAMME_CREATE);

  const isMandatoryFieldsEmpty = () => !(editedProgramme?.code && editedProgramme?.name);

  const canSave = () => canEdit
    && !isMandatoryFieldsEmpty()
    && !editedProgramme?.isDeleted
    && !_.isEqual(programme, editedProgramme);

  const handleSave = async () => {
    const params = titleParams(editedProgramme);
    const isUpdate = !!programme?.id;
    const outcome = await (isUpdate
      ? updateProgramme(
        editedProgramme,
        formatMessageWithValues(intl, 'socialProtection', 'programme.update.mutationLabel', params),
      )
      : createProgramme(
        editedProgramme,
        formatMessageWithValues(intl, 'socialProtection', 'programme.create.mutationLabel', params),
      ));
    if (isFailedOutcome(outcome)) {
      showFailure(translate, outcome);
      return;
    }
    fetchProgramme(isUpdate ? [`id: "${programme.id}"`] : [`code: "${editedProgramme.code}"`]);
  };

  const onDelete = async () => {
    const outcome = await deleteProgramme(
      programme,
      formatMessageWithValues(intl, 'socialProtection', 'programme.delete.mutationLabel', {
        name: programme?.name,
      }),
    );
    if (isFailedOutcome(outcome)) {
      showFailure(translate, outcome);
    } else {
      back();
    }
  };

  const openDeleteConfirmDialog = () => coreConfirm(
    formatMessageWithValues(intl, 'socialProtection', 'programme.delete.confirm.title', titleParams(programme)),
    translate('programme.delete.confirm.message'),
    { onConfirm: onDelete },
  );

  const actions = [
    !!programme && !programme.isDeleted && rights.includes(RIGHT_PROGRAMME_DELETE) && {
      doIt: openDeleteConfirmDialog,
      icon: <DeleteIcon />,
      tooltip: translate('programme.deleteButtonTooltip'),
    },
  ];

  return (
    canOpen && (
    <StyledPage>
      <Form
        module="socialProtection"
        title="programme.pageTitle"
        titleParams={titleParams(programme)}
        openDirty
        edited={editedProgramme}
        onEditedChanged={setEditedProgramme}
        back={back}
        reset={reset}
        setReset={setReset}
        canSave={canSave}
        save={() => { handleSave(); }}
        HeadPanel={ProgrammeHeadPanel}
        Panels={[ProgrammeMembersPanel]}
        rights={rights}
        actions={actions}
        saveTooltip={translate(`programme.saveButton.tooltip.${canSave() ? 'enabled' : 'disabled'}`)}
      />
    </StyledPage>
    )
  );
}

const mapStateToProps = (state, props) => ({
  rights: !!state.core && !!state.core.user && !!state.core.user.i_user ? state.core.user.i_user.rights : [],
  programmeUuid: props.match.params.programme_uuid,
  programme: state.socialProtection.programme,
});

const mapDispatchToProps = (dispatch) => bindActionCreators({
  fetchProgramme,
  clearProgramme,
  createProgramme,
  updateProgramme,
  deleteProgramme,
  showFailure: programmeFailureAlert,
  coreConfirm,
}, dispatch);

export { ProgrammePage };
export default withHistory(
  withModulesManager(injectIntl(connect(mapStateToProps, mapDispatchToProps)(ProgrammePage))),
);
