/* eslint-disable import/no-extraneous-dependencies -- Vitest runs from the frontend assembly */
import { describe, expect, it, vi } from 'vitest';

vi.mock('@openimis/fe-core', () => ({
  coreAlert: vi.fn((title, message, detail) => ({ type: 'ALERT', title, message, detail })),
  mutationErrorText: (error) => (Array.isArray(error) ? error : [error])
    .map((e) => [e?.message, e?.detail].filter(Boolean).join(': ')).join('; '),
}));

const {
  isFailedOutcome, programmeErrorTranslationId, programmeFailureAlert,
} = await import('./programme-errors');

const translate = (id) => id;

describe('programme errors', () => {
  it('maps a service error object to its translation id', () => {
    expect(programmeErrorTranslationId({ message: 'social_protection.programme.not_a_member', detail: 'x' }))
      .toBe('programme.error.notAMember');
  });

  it('maps a list of service errors and plain text', () => {
    expect(programmeErrorTranslationId([{ message: 'other' }, { message: 'social_protection.programme.not_found' }]))
      .toBe('programme.error.notFound');
    expect(programmeErrorTranslationId('failed: social_protection.programme.no_users'))
      .toBe('programme.error.noUsers');
  });

  it('knows no id for an unknown or empty error', () => {
    expect(programmeErrorTranslationId('boom')).toBeNull();
    expect(programmeErrorTranslationId(null)).toBeNull();
  });

  it('alerts the translated reason with the raw error as detail', () => {
    const alert = programmeFailureAlert(translate, {
      status: 1, error: { message: 'social_protection.validation.programme.code_exists' },
    });

    expect(alert).toMatchObject({
      title: 'programme.error.title',
      message: 'programme.error.codeExists',
      detail: 'social_protection.validation.programme.code_exists',
    });
  });

  it('alerts the generic message for an unknown error', () => {
    expect(programmeFailureAlert(translate, { status: 1, error: 'boom' }).message).toBe('programme.error.generic');
  });

  it('reads status 1 as a failure', () => {
    expect(isFailedOutcome({ status: 1 })).toBe(true);
    expect(isFailedOutcome({ status: 2 })).toBe(false);
    expect(isFailedOutcome(null)).toBe(false);
  });
});
