import { useId, useState, type FormEvent } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import type { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import {
  DEFAULT_WORKSHOP_COHORT,
  WORKSHOP_CODING_EXPERIENCE_VALUES,
  WORKSHOP_QA_EXPERIENCE_VALUES,
  WorkshopApplicationSchema,
  type WorkshopApplicationStatus,
  type WorkshopCodingExperience,
  type WorkshopDepositPreference,
  type WorkshopQaExperience,
} from '@/lib/workshop-application';
import {
  submitWorkshopApplication,
  type SubmitWorkshopApplicationResponse,
} from '@/server/workshop.fn';

export type WorkshopApplicationSubmitFn = (input: {
  data: z.input<typeof WorkshopApplicationSchema>;
}) => Promise<SubmitWorkshopApplicationResponse>;

export interface WorkshopApplicationOption {
  value: string;
  label: string;
}

export interface WorkshopApplicationCopy {
  formTitle: string;
  formSubtitle: string;
  nameLabel: string;
  namePlaceholder: string;
  emailLabel: string;
  emailPlaceholder: string;
  contactLabel: string;
  contactPlaceholder: string;
  qaExperienceLabel: string;
  qaExperiencePlaceholder: string;
  qaExperienceOptions: readonly {
    value: WorkshopQaExperience;
    label: string;
  }[];
  codingExperienceLabel: string;
  codingExperiencePlaceholder: string;
  codingExperienceOptions: readonly {
    value: WorkshopCodingExperience;
    label: string;
  }[];
  motivationLabel: string;
  motivationPlaceholder: string;
  depositLabel: string;
  willingLabel: string;
  willingNote: string;
  waiverLabel: string;
  waiverNote: string;
  waiverReasonLabel: string;
  waiverReasonPlaceholder: string;
  commitsScheduleLabel: string;
  commitsAiSubLabel: string;
  submit: string;
  submitting: string;
  helper: string;
  errors: {
    name: string;
    email: string;
    contactHandle: string;
    qaExperience: string;
    codingExperience: string;
    motivation: string;
    depositWaiverReason: string;
    commitsSchedule: string;
    commitsAiSub: string;
  };
  successTitle: string;
  successMessage: string;
  alreadyAppliedTitle: string;
  alreadyAppliedMessage: string;
  rateLimitError: string;
  errorMessage: string;
  reset: string;
}

export interface WorkshopApplicationFormProps {
  copy: WorkshopApplicationCopy;
  submitFn?: WorkshopApplicationSubmitFn | undefined;
  cohortSlug?: string | undefined;
  testId?: string | undefined;
  className?: string | undefined;
}

interface FieldErrors {
  name?: string | undefined;
  email?: string | undefined;
  contactHandle?: string | undefined;
  qaExperience?: string | undefined;
  codingExperience?: string | undefined;
  motivation?: string | undefined;
  depositWaiverReason?: string | undefined;
  commitsSchedule?: string | undefined;
  commitsAiSub?: string | undefined;
}

type SubmissionState =
  | { status: 'idle' }
  | { status: 'submitting' }
  | {
      status: 'success';
      alreadyApplied: boolean;
      applicationStatus?: WorkshopApplicationStatus | undefined;
    }
  | { status: 'error'; kind: 'rate-limit' | 'server' };

function isRateLimitError(message: string): boolean {
  return /rate limit|too many requests|429/i.test(message);
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return '';
}

function isQaExperienceValue(value: string): value is WorkshopQaExperience {
  return (WORKSHOP_QA_EXPERIENCE_VALUES as readonly string[]).includes(value);
}

function isCodingExperienceValue(
  value: string,
): value is WorkshopCodingExperience {
  return (WORKSHOP_CODING_EXPERIENCE_VALUES as readonly string[]).includes(
    value,
  );
}

export function WorkshopApplicationForm({
  copy,
  submitFn = submitWorkshopApplication,
  cohortSlug = DEFAULT_WORKSHOP_COHORT,
  testId = 'workshop-application-form',
  className,
}: WorkshopApplicationFormProps) {
  const nameId = useId();
  const emailId = useId();
  const contactId = useId();
  const qaExpId = useId();
  const codingExpId = useId();
  const motivationId = useId();
  const depositRadioName = useId();
  const waiverReasonId = useId();
  const scheduleId = useId();
  const aiSubId = useId();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [contactHandle, setContactHandle] = useState('');
  const [qaExperience, setQaExperience] = useState('');
  const [codingExperience, setCodingExperience] = useState('');
  const [motivation, setMotivation] = useState('');
  const [depositPreference, setDepositPreference] =
    useState<WorkshopDepositPreference>('WILLING');
  const [depositWaiverReason, setDepositWaiverReason] = useState('');
  const [commitsSchedule, setCommitsSchedule] = useState(false);
  const [commitsAiSub, setCommitsAiSub] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [state, setState] = useState<SubmissionState>({ status: 'idle' });

  const isSubmitting = state.status === 'submitting';
  const isSuccess = state.status === 'success';
  const formBannerError =
    state.status === 'error'
      ? state.kind === 'rate-limit'
        ? copy.rateLimitError
        : copy.errorMessage
      : null;

  function clearFieldError(field: keyof FieldErrors) {
    setFieldErrors((prev) => {
      switch (field) {
        case 'name':
          return { ...prev, name: undefined };
        case 'email':
          return { ...prev, email: undefined };
        case 'contactHandle':
          return { ...prev, contactHandle: undefined };
        case 'qaExperience':
          return { ...prev, qaExperience: undefined };
        case 'codingExperience':
          return { ...prev, codingExperience: undefined };
        case 'motivation':
          return { ...prev, motivation: undefined };
        case 'depositWaiverReason':
          return { ...prev, depositWaiverReason: undefined };
        case 'commitsSchedule':
          return { ...prev, commitsSchedule: undefined };
        case 'commitsAiSub':
          return { ...prev, commitsAiSub: undefined };
      }
    });
  }

  function resetForm() {
    setName('');
    setEmail('');
    setContactHandle('');
    setQaExperience('');
    setCodingExperience('');
    setMotivation('');
    setDepositPreference('WILLING');
    setDepositWaiverReason('');
    setCommitsSchedule(false);
    setCommitsAiSub(false);
    setFieldErrors({});
    setState({ status: 'idle' });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const nextErrors: FieldErrors = {};
    if (!isQaExperienceValue(qaExperience)) {
      nextErrors.qaExperience = copy.errors.qaExperience;
    }
    if (!isCodingExperienceValue(codingExperience)) {
      nextErrors.codingExperience = copy.errors.codingExperience;
    }

    const candidatePayload = {
      cohortSlug,
      name,
      email,
      contactHandle,
      qaExperience: isQaExperienceValue(qaExperience)
        ? qaExperience
        : 'manual_1_3y',
      codingExperience: isCodingExperienceValue(codingExperience)
        ? codingExperience
        : 'none',
      motivation,
      depositPreference,
      depositWaiverReason,
      commitsSchedule: commitsSchedule as true,
      commitsAiSub: commitsAiSub as true,
    };

    const parsed = WorkshopApplicationSchema.safeParse(candidatePayload);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === 'name' && !nextErrors.name) {
          nextErrors.name = copy.errors.name;
        } else if (key === 'email' && !nextErrors.email) {
          nextErrors.email = copy.errors.email;
        } else if (key === 'contactHandle' && !nextErrors.contactHandle) {
          nextErrors.contactHandle = copy.errors.contactHandle;
        } else if (key === 'motivation' && !nextErrors.motivation) {
          nextErrors.motivation = copy.errors.motivation;
        } else if (
          key === 'depositWaiverReason' &&
          !nextErrors.depositWaiverReason
        ) {
          nextErrors.depositWaiverReason = copy.errors.depositWaiverReason;
        } else if (key === 'commitsSchedule' && !nextErrors.commitsSchedule) {
          nextErrors.commitsSchedule = copy.errors.commitsSchedule;
        } else if (key === 'commitsAiSub' && !nextErrors.commitsAiSub) {
          nextErrors.commitsAiSub = copy.errors.commitsAiSub;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    if (nextErrors.qaExperience || nextErrors.codingExperience) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setState({ status: 'submitting' });

    try {
      const response = await submitFn({ data: parsed.data });
      if (response.success) {
        if (response.alreadyApplied) {
          setState({
            status: 'success',
            alreadyApplied: true,
            applicationStatus: response.status,
          });
          return;
        }
        setState({ status: 'success', alreadyApplied: false });
        return;
      }

      setState({
        status: 'error',
        kind: isRateLimitError(response.error) ? 'rate-limit' : 'server',
      });
    } catch (error) {
      const rawMessage = getErrorMessage(error);
      setState({
        status: 'error',
        kind: isRateLimitError(rawMessage) ? 'rate-limit' : 'server',
      });
    }
  }

  return (
    <div
      data-testid={testId}
      className={cn(
        'min-w-0 rounded-2xl border border-[var(--soft-border)] bg-[var(--warm-canvas)] p-5 shadow-xs sm:p-7',
        className,
      )}
    >
      <div className="mb-5">
        <h3 className="text-xl font-semibold tracking-[-0.025em] text-[var(--graphite)]">
          {copy.formTitle}
        </h3>
        <p className="mt-1.5 text-sm leading-6 text-[var(--muted-graphite)]">
          {copy.formSubtitle}
        </p>
      </div>

      {isSuccess ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-[#23856d]/30 bg-[#eef8f4] p-5 text-[var(--graphite)]"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-[#23856d]"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-base font-semibold tracking-[-0.015em]">
                {state.alreadyApplied
                  ? copy.alreadyAppliedTitle
                  : copy.successTitle}
              </p>
              <p className="text-sm leading-6 text-[var(--muted-graphite)]">
                {state.alreadyApplied
                  ? copy.alreadyAppliedMessage.replace(
                      '{{status}}',
                      state.applicationStatus ?? 'APPLIED',
                    )
                  : copy.successMessage}
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={resetForm}
                  className="inline-flex min-h-11 items-center text-sm font-medium text-[var(--brand-orange-text)] underline-offset-4 hover:underline"
                >
                  {copy.reset}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            void handleSubmit(e);
          }}
          noValidate
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor={nameId}>{copy.nameLabel}</Label>
              <Input
                id={nameId}
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (fieldErrors.name) clearFieldError('name');
                }}
                placeholder={copy.namePlaceholder}
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.name)}
                className="border-[var(--soft-border)] bg-[var(--paper-surface)] text-[var(--graphite)]"
              />
              {fieldErrors.name && (
                <p className="text-xs text-[#c74b42]">{fieldErrors.name}</p>
              )}
            </div>

            <div className="min-w-0 space-y-1.5">
              <Label htmlFor={emailId}>{copy.emailLabel}</Label>
              <Input
                id={emailId}
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) clearFieldError('email');
                }}
                placeholder={copy.emailPlaceholder}
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.email)}
                className="border-[var(--soft-border)] bg-[var(--paper-surface)] text-[var(--graphite)]"
              />
              {fieldErrors.email && (
                <p className="text-xs text-[#c74b42]">{fieldErrors.email}</p>
              )}
            </div>
          </div>

          <div className="min-w-0 space-y-1.5">
            <Label htmlFor={contactId}>{copy.contactLabel}</Label>
            <Input
              id={contactId}
              type="text"
              value={contactHandle}
              onChange={(e) => {
                setContactHandle(e.target.value);
                if (fieldErrors.contactHandle) clearFieldError('contactHandle');
              }}
              placeholder={copy.contactPlaceholder}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.contactHandle)}
              className="border-[var(--soft-border)] bg-[var(--paper-surface)] text-[var(--graphite)]"
            />
            {fieldErrors.contactHandle && (
              <p className="text-xs text-[#c74b42]">
                {fieldErrors.contactHandle}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor={qaExpId}>{copy.qaExperienceLabel}</Label>
              <select
                id={qaExpId}
                value={qaExperience}
                onChange={(e) => {
                  setQaExperience(e.target.value);
                  if (fieldErrors.qaExperience) clearFieldError('qaExperience');
                }}
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.qaExperience)}
                className="h-11 w-full min-w-0 rounded-lg border border-[var(--soft-border)] bg-[var(--paper-surface)] px-3 text-base text-[var(--graphite)] shadow-none outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive md:text-sm"
              >
                <option value="">{copy.qaExperiencePlaceholder}</option>
                {copy.qaExperienceOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              {fieldErrors.qaExperience && (
                <p className="text-xs text-[#c74b42]">
                  {fieldErrors.qaExperience}
                </p>
              )}
            </div>

            <div className="min-w-0 space-y-1.5">
              <Label htmlFor={codingExpId}>{copy.codingExperienceLabel}</Label>
              <select
                id={codingExpId}
                value={codingExperience}
                onChange={(e) => {
                  setCodingExperience(e.target.value);
                  if (fieldErrors.codingExperience) {
                    clearFieldError('codingExperience');
                  }
                }}
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.codingExperience)}
                className="h-11 w-full min-w-0 rounded-lg border border-[var(--soft-border)] bg-[var(--paper-surface)] px-3 text-base text-[var(--graphite)] shadow-none outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive md:text-sm"
              >
                <option value="">{copy.codingExperiencePlaceholder}</option>
                {copy.codingExperienceOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              {fieldErrors.codingExperience && (
                <p className="text-xs text-[#c74b42]">
                  {fieldErrors.codingExperience}
                </p>
              )}
            </div>
          </div>

          <div className="min-w-0 space-y-1.5">
            <Label htmlFor={motivationId}>{copy.motivationLabel}</Label>
            <Textarea
              id={motivationId}
              rows={3}
              value={motivation}
              onChange={(e) => {
                setMotivation(e.target.value);
                if (fieldErrors.motivation) clearFieldError('motivation');
              }}
              placeholder={copy.motivationPlaceholder}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.motivation)}
              className="border-[var(--soft-border)] bg-[var(--paper-surface)] text-[var(--graphite)]"
            />
            {fieldErrors.motivation && (
              <p className="text-xs text-[#c74b42]">{fieldErrors.motivation}</p>
            )}
          </div>

          <fieldset className="space-y-2.5">
            <legend className="text-sm font-medium text-[var(--graphite)]">
              {copy.depositLabel}
            </legend>
            <div className="grid gap-2.5">
              <label
                className={cn(
                  'flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition-colors',
                  depositPreference === 'WILLING'
                    ? 'border-[var(--brand-orange)] bg-[var(--paper-surface)]'
                    : 'border-[var(--soft-border)] bg-[var(--paper-surface)]/70',
                )}
              >
                <input
                  type="radio"
                  name={depositRadioName}
                  value="WILLING"
                  checked={depositPreference === 'WILLING'}
                  onChange={() => {
                    setDepositPreference('WILLING');
                    clearFieldError('depositWaiverReason');
                  }}
                  disabled={isSubmitting}
                  className="mt-1 h-4 w-4 shrink-0 accent-[var(--brand-orange-deep)]"
                />
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-[var(--graphite)]">
                    {copy.willingLabel}
                  </span>
                  <span className="mt-0.5 block text-xs leading-5 text-[var(--muted-graphite)]">
                    {copy.willingNote}
                  </span>
                </span>
              </label>

              <label
                className={cn(
                  'flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition-colors',
                  depositPreference === 'WAIVER_REQUESTED'
                    ? 'border-[var(--brand-orange)] bg-[var(--paper-surface)]'
                    : 'border-[var(--soft-border)] bg-[var(--paper-surface)]/70',
                )}
              >
                <input
                  type="radio"
                  name={depositRadioName}
                  value="WAIVER_REQUESTED"
                  checked={depositPreference === 'WAIVER_REQUESTED'}
                  onChange={() => setDepositPreference('WAIVER_REQUESTED')}
                  disabled={isSubmitting}
                  className="mt-1 h-4 w-4 shrink-0 accent-[var(--brand-orange-deep)]"
                />
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-[var(--graphite)]">
                    {copy.waiverLabel}
                  </span>
                  <span className="mt-0.5 block text-xs leading-5 text-[var(--muted-graphite)]">
                    {copy.waiverNote}
                  </span>
                </span>
              </label>
            </div>
          </fieldset>

          {depositPreference === 'WAIVER_REQUESTED' && (
            <div className="min-w-0 space-y-1.5 rounded-lg border border-[var(--brand-orange)]/25 bg-[var(--orange-tint)]/35 p-3.5">
              <Label htmlFor={waiverReasonId}>{copy.waiverReasonLabel}</Label>
              <Textarea
                id={waiverReasonId}
                rows={3}
                value={depositWaiverReason}
                onChange={(e) => {
                  setDepositWaiverReason(e.target.value);
                  if (fieldErrors.depositWaiverReason) {
                    clearFieldError('depositWaiverReason');
                  }
                }}
                placeholder={copy.waiverReasonPlaceholder}
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.depositWaiverReason)}
                className="border-[var(--soft-border)] bg-[var(--paper-surface)] text-[var(--graphite)]"
              />
              {fieldErrors.depositWaiverReason && (
                <p className="text-xs text-[#c74b42]">
                  {fieldErrors.depositWaiverReason}
                </p>
              )}
            </div>
          )}

          <div className="space-y-2.5 pt-1">
            <div>
              <label
                htmlFor={scheduleId}
                className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-[var(--soft-border)] bg-[var(--paper-surface)] p-3 text-sm leading-6 text-[var(--graphite)]"
              >
                <input
                  id={scheduleId}
                  type="checkbox"
                  checked={commitsSchedule}
                  onChange={(e) => {
                    setCommitsSchedule(e.target.checked);
                    if (fieldErrors.commitsSchedule) {
                      clearFieldError('commitsSchedule');
                    }
                  }}
                  disabled={isSubmitting}
                  className="mt-1 h-4 w-4 shrink-0 accent-[var(--brand-orange-deep)]"
                />
                <span>{copy.commitsScheduleLabel}</span>
              </label>
              {fieldErrors.commitsSchedule && (
                <p className="mt-1 text-xs text-[#c74b42]">
                  {fieldErrors.commitsSchedule}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor={aiSubId}
                className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-[var(--soft-border)] bg-[var(--paper-surface)] p-3 text-sm leading-6 text-[var(--graphite)]"
              >
                <input
                  id={aiSubId}
                  type="checkbox"
                  checked={commitsAiSub}
                  onChange={(e) => {
                    setCommitsAiSub(e.target.checked);
                    if (fieldErrors.commitsAiSub) {
                      clearFieldError('commitsAiSub');
                    }
                  }}
                  disabled={isSubmitting}
                  className="mt-1 h-4 w-4 shrink-0 accent-[var(--brand-orange-deep)]"
                />
                <span>{copy.commitsAiSubLabel}</span>
              </label>
              {fieldErrors.commitsAiSub && (
                <p className="mt-1 text-xs text-[#c74b42]">
                  {fieldErrors.commitsAiSub}
                </p>
              )}
            </div>
          </div>

          {formBannerError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-[#c74b42]/30 bg-[#fdf3f2] px-3.5 py-2.5 text-sm text-[#9c322a]"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{formBannerError}</span>
            </div>
          )}

          <div className="pt-2">
            <Button
              type="submit"
              disabled={isSubmitting}
              className="motion-press h-12 w-full rounded-lg bg-[var(--brand-orange-deep)] px-5 text-[15px] font-medium text-white shadow-none hover:bg-[#9c3618] sm:w-auto"
            >
              {isSubmitting ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  {copy.submitting}
                </>
              ) : (
                <>
                  {copy.submit}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </Button>
            <p className="mt-2.5 text-xs leading-5 text-[var(--muted-graphite)]">
              {copy.helper}
            </p>
          </div>
        </form>
      )}
    </div>
  );
}
