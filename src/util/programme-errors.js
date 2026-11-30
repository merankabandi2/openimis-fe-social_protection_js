import { coreAlert, mutationErrorText } from '@openimis/fe-core';

// Backend error keys of the programme feature, mapped to translation ids of the module.
export const PROGRAMME_ERROR_KEYS = {
  'social_protection.programme.invalid_header': 'programme.error.invalidHeader',
  'social_protection.programme.not_a_member': 'programme.error.notAMember',
  'social_protection.programme.not_found': 'programme.error.notFound',
  'social_protection.programme.benefit_plan_out_of_scope': 'programme.error.benefitPlanOutOfScope',
  'social_protection.programme.no_users': 'programme.error.noUsers',
  'social_protection.programme.unknown_users': 'programme.error.unknownUsers',
  'social_protection.validation.programme.code_exists': 'programme.error.codeExists',
  'social_protection.validation.programme.has_benefit_plans': 'programme.error.hasBenefitPlans',
  'social_protection.programme.change_requires_superuser': 'programme.error.changeRequiresSuperuser',
  'social_protection.export.field_not_allowed': 'programme.error.exportFieldNotAllowed',
  'social_protection.validation.upload_not_in_benefit_plan': 'programme.error.uploadNotInBenefitPlan',
};

export const INVALID_PROGRAMME_HEADER_ERROR = 'social_protection.programme.invalid_header';

// Text of a mutation error as waitForMutation returns it: plain text, a service error or a list of them.
const errorText = (error) => (typeof error === 'string' ? error : mutationErrorText(error));

// Translation id for the first known error key found in `error`, null when none matches.
export const programmeErrorTranslationId = (error) => {
  const haystack = errorText(error);
  if (!haystack) return null;
  const key = Object.keys(PROGRAMME_ERROR_KEYS).find((k) => haystack.includes(k));
  return key ? PROGRAMME_ERROR_KEYS[key] : null;
};

// A mutation log with status 1 is a failed mutation.
export const isFailedOutcome = (outcome) => outcome?.status === 1;

// Alert action describing a failed mutation; `translate` maps a module translation id to text.
export const programmeFailureAlert = (translate, outcome) => coreAlert(
  translate('programme.error.title'),
  translate(programmeErrorTranslationId(outcome?.error) || 'programme.error.generic'),
  errorText(outcome?.error) || undefined,
);
