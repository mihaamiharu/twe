import { afterEach, describe, expect, it, mock } from 'bun:test';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import {
  WorkshopApplicationForm,
  type WorkshopApplicationCopy,
  type WorkshopApplicationSubmitFn,
} from '@/components/workshop-application-form';
import workshopsId from '@/lib/i18n/resources/id/workshops.json';
import {
  DEFAULT_WORKSHOP_COHORT,
  formatCsvCell,
  WORKSHOP_CODING_EXPERIENCE_VALUES,
  WORKSHOP_QA_EXPERIENCE_VALUES,
  WorkshopApplicationSchema,
} from '@/lib/workshop-application';

const appCopySource = workshopsId.playwright.application;

const TEST_FORM_COPY: WorkshopApplicationCopy = {
  formTitle: appCopySource.formTitle,
  formSubtitle: appCopySource.formSubtitle,
  nameLabel: appCopySource.nameLabel,
  namePlaceholder: appCopySource.namePlaceholder,
  emailLabel: appCopySource.emailLabel,
  emailPlaceholder: appCopySource.emailPlaceholder,
  contactLabel: appCopySource.contactLabel,
  contactPlaceholder: appCopySource.contactPlaceholder,
  qaExperienceLabel: appCopySource.qaExperienceLabel,
  qaExperiencePlaceholder: appCopySource.qaExperiencePlaceholder,
  qaExperienceOptions: WORKSHOP_QA_EXPERIENCE_VALUES.map((value) => ({
    value,
    label: appCopySource.qaExperienceOptions[value],
  })),
  codingExperienceLabel: appCopySource.codingExperienceLabel,
  codingExperiencePlaceholder: appCopySource.codingExperiencePlaceholder,
  codingExperienceOptions: WORKSHOP_CODING_EXPERIENCE_VALUES.map((value) => ({
    value,
    label: appCopySource.codingExperienceOptions[value],
  })),
  motivationLabel: appCopySource.motivationLabel,
  motivationPlaceholder: appCopySource.motivationPlaceholder,
  depositLabel: appCopySource.depositLabel,
  willingLabel: appCopySource.willingLabel,
  willingNote: appCopySource.willingNote,
  waiverLabel: appCopySource.waiverLabel,
  waiverNote: appCopySource.waiverNote,
  waiverReasonLabel: appCopySource.waiverReasonLabel,
  waiverReasonPlaceholder: appCopySource.waiverReasonPlaceholder,
  commitsScheduleLabel: appCopySource.commitsScheduleLabel,
  commitsAiSubLabel: appCopySource.commitsAiSubLabel,
  submit: appCopySource.submit,
  submitting: appCopySource.submitting,
  helper: appCopySource.helper,
  errors: appCopySource.errors,
  successTitle: appCopySource.successTitle,
  successMessage: appCopySource.successMessage,
  alreadyAppliedTitle: appCopySource.alreadyAppliedTitle,
  alreadyAppliedMessage: appCopySource.alreadyAppliedMessage,
  rateLimitError: appCopySource.rateLimitError,
  errorMessage: appCopySource.errorMessage,
  reset: appCopySource.reset,
};

const VALID_BASE_PAYLOAD = {
  cohortSlug: DEFAULT_WORKSHOP_COHORT,
  name: 'Rina Manual QA',
  email: 'rina@example.com',
  contactHandle: '081234567890',
  qaExperience: 'manual_1_3y' as const,
  codingExperience: 'postman_basic' as const,
  motivation:
    'Ingin transisi dari QA manual ke Playwright API dan Web agar bisa bangun test suite di kantor.',
  depositPreference: 'WILLING' as const,
  depositWaiverReason: '',
  commitsSchedule: true as const,
  commitsAiSub: true as const,
};

describe('WorkshopApplicationSchema & CSV helper', () => {
  it('accepts valid WILLING application without waiver reason', () => {
    const result = WorkshopApplicationSchema.safeParse(VALID_BASE_PAYLOAD);
    expect(result.success).toBe(true);
  });

  it('requires depositWaiverReason of >= 10 chars when WAIVER_REQUESTED is selected', () => {
    const emptyWaiver = WorkshopApplicationSchema.safeParse({
      ...VALID_BASE_PAYLOAD,
      depositPreference: 'WAIVER_REQUESTED',
      depositWaiverReason: '   ',
    });
    expect(emptyWaiver.success).toBe(false);
    if (!emptyWaiver.success) {
      expect(
        emptyWaiver.error.issues.some(
          (issue) => issue.path[0] === 'depositWaiverReason',
        ),
      ).toBe(true);
    }

    const shortWaiver = WorkshopApplicationSchema.safeParse({
      ...VALID_BASE_PAYLOAD,
      depositPreference: 'WAIVER_REQUESTED',
      depositWaiverReason: 'belum ada',
    });
    expect(shortWaiver.success).toBe(false);

    const validWaiver = WorkshopApplicationSchema.safeParse({
      ...VALID_BASE_PAYLOAD,
      depositPreference: 'WAIVER_REQUESTED',
      depositWaiverReason: 'Saat ini baru kena layoff dan sedang cari kerja.',
    });
    expect(validWaiver.success).toBe(true);
  });

  it('rejects unchecked schedule or AI subscription commitments', () => {
    const missingSchedule = WorkshopApplicationSchema.safeParse({
      ...VALID_BASE_PAYLOAD,
      commitsSchedule: false,
    });
    expect(missingSchedule.success).toBe(false);

    const missingAi = WorkshopApplicationSchema.safeParse({
      ...VALID_BASE_PAYLOAD,
      commitsAiSub: false,
    });
    expect(missingAi.success).toBe(false);
  });

  it('escapes quotes/commas and neutralizes formula prefixes in CSV cells', () => {
    expect(formatCsvCell('Hello, "QA"')).toBe('"Hello, ""QA"""');
    expect(formatCsvCell('=CMD("calc")')).toBe('"\'=CMD(""calc"")"');
    expect(formatCsvCell('+628123456')).toBe('"\'+628123456"');
  });
});

describe('WorkshopApplicationForm UI', () => {
  afterEach(() => {
    cleanup();
  });

  function fillCoreFields() {
    fireEvent.change(screen.getByLabelText(TEST_FORM_COPY.nameLabel), {
      target: { value: 'Rina Manual QA' },
    });
    fireEvent.change(screen.getByLabelText(TEST_FORM_COPY.emailLabel), {
      target: { value: 'rina@example.com' },
    });
    fireEvent.change(screen.getByLabelText(TEST_FORM_COPY.contactLabel), {
      target: { value: '@rina_qa' },
    });
    fireEvent.change(screen.getByLabelText(TEST_FORM_COPY.qaExperienceLabel), {
      target: { value: 'manual_1_3y' },
    });
    fireEvent.change(
      screen.getByLabelText(TEST_FORM_COPY.codingExperienceLabel),
      {
        target: { value: 'postman_basic' },
      },
    );
    fireEvent.change(screen.getByLabelText(TEST_FORM_COPY.motivationLabel), {
      target: {
        value:
          'Sudah 2 tahun QA manual, ingin mulai belajar Playwright API dan Web.',
      },
    });
    fireEvent.click(screen.getByLabelText(TEST_FORM_COPY.commitsScheduleLabel));
    fireEvent.click(screen.getByLabelText(TEST_FORM_COPY.commitsAiSubLabel));
  }

  it('toggles deposit waiver reason field and submits WAIVER_REQUESTED application cleanly', async () => {
    const submitFn = mock<WorkshopApplicationSubmitFn>(() =>
      Promise.resolve({
        success: true,
        alreadyApplied: false,
        id: 'app-123',
      }),
    );

    render(
      <WorkshopApplicationForm copy={TEST_FORM_COPY} submitFn={submitFn} />,
    );

    expect(
      screen.queryByLabelText(TEST_FORM_COPY.waiverReasonLabel),
    ).toBeNull();

    fillCoreFields();

    const waiverRadio = screen.getByRole('radio', {
      name: /Belum bisa deposit dulu/i,
    });
    fireEvent.click(waiverRadio);

    const waiverInput = screen.getByLabelText(TEST_FORM_COPY.waiverReasonLabel);
    expect(waiverInput).toBeTruthy();

    fireEvent.change(waiverInput, {
      target: {
        value: 'Saat ini sedang tidak bekerja dan prioritas kebutuhan rumah.',
      },
    });

    const submitButton = screen.getByRole('button', {
      name: TEST_FORM_COPY.submit,
    });
    fireEvent.submit(submitButton.closest('form')!);

    await waitFor(() => {
      expect(submitFn).toHaveBeenCalledTimes(1);
    });

    expect(submitFn).toHaveBeenCalledWith({
      data: {
        cohortSlug: DEFAULT_WORKSHOP_COHORT,
        name: 'Rina Manual QA',
        email: 'rina@example.com',
        contactHandle: '@rina_qa',
        qaExperience: 'manual_1_3y',
        codingExperience: 'postman_basic',
        motivation:
          'Sudah 2 tahun QA manual, ingin mulai belajar Playwright API dan Web.',
        depositPreference: 'WAIVER_REQUESTED',
        depositWaiverReason:
          'Saat ini sedang tidak bekerja dan prioritas kebutuhan rumah.',
        commitsSchedule: true,
        commitsAiSub: true,
      },
    });

    const status = await screen.findByRole('status');
    expect(status.textContent).toContain(TEST_FORM_COPY.successTitle);
  });

  it('renders already-applied message with current status when email already registered', async () => {
    const submitFn = mock<WorkshopApplicationSubmitFn>(() =>
      Promise.resolve({
        success: true,
        alreadyApplied: true,
        status: 'APPLIED',
      }),
    );

    render(
      <WorkshopApplicationForm copy={TEST_FORM_COPY} submitFn={submitFn} />,
    );

    fillCoreFields();
    const submitButton = screen.getByRole('button', {
      name: TEST_FORM_COPY.submit,
    });
    fireEvent.submit(submitButton.closest('form')!);

    const status = await screen.findByRole('status');
    expect(status.textContent).toContain(TEST_FORM_COPY.alreadyAppliedTitle);
    expect(status.textContent).toContain('APPLIED');
  });
});
