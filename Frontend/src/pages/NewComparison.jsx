import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import toast from 'react-hot-toast';
import { Briefcase, Check, ClipboardPaste, FolderOpen, Info, Loader2, ShieldCheck, Sparkles, Upload, UserRound } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import FileDropzone from '../components/FileDropzone.jsx';
import SavedPicker from '../components/SavedPicker.jsx';
import { createComparison } from '../api/comparisonApi.js';
import { getErrorMessage } from '../api/axios.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

const MAX_SIZE = 5 * 1024 * 1024;
const JD_TEXT_MIN = 200;
const JD_TEXT_MAX = 20000;
const STEPS = [
  { label: 'Reading JD', detail: 'Extracting the role, skills and requirements' },
  { label: 'Checking skills', detail: 'Looking for evidence of every skill in the resume' },
  { label: 'Scoring', detail: 'Calculating the match score with fixed weights' },
];
const STEP_INTERVAL_MS = 7000;

const extensionOf = (file) => file?.name?.split('.').pop()?.toLowerCase();

const fileRules = (allowed, label) =>
  yup
    .mixed()
    .nullable()
    .test('type', `${label} must be a ${allowed.map((e) => e.toUpperCase()).join(', ')} file`, (file) =>
      !file || allowed.includes(extensionOf(file)),
    )
    .test('size', 'File must be 5 MB or smaller', (file) => !file || file.size <= MAX_SIZE);

// jdMode: 'upload' | 'paste' | 'saved'; resumeMode: 'upload' | 'saved'.
// "saved" reuses the JD or resume of an earlier comparison (jdFromId / resumeFromId).
const schema = yup.object({
  jdMode: yup.string(),
  resumeMode: yup.string(),
  jdFromId: yup
    .string()
    .nullable()
    .when('jdMode', { is: 'saved', then: (s) => s.required('Pick a saved job description') }),
  resumeFromId: yup
    .string()
    .nullable()
    .when('resumeMode', { is: 'saved', then: (s) => s.required('Pick a saved resume') }),
  jdFile: fileRules(['pdf', 'docx', 'txt'], 'Job description'),
  jdText: yup
    .string()
    .trim()
    .when(['jdFile', 'jdMode'], {
      is: (file, mode) => !file && mode !== 'saved',
      then: (s) =>
        s
          .required('Upload a JD file or paste the JD text')
          .min(JD_TEXT_MIN, `Paste at least ${JD_TEXT_MIN} characters`)
          .max(JD_TEXT_MAX, `Keep it under ${JD_TEXT_MAX.toLocaleString()} characters`),
      otherwise: (s) => s.notRequired(),
    }),
  resumeFile: fileRules(['pdf', 'docx'], 'Resume').when('resumeMode', {
    is: 'saved',
    then: (s) => s.notRequired(),
    otherwise: (s) => s.required('Upload the resume'),
  }),
});

function StepTracker({ jdDone, resumeDone }) {
  const items = [
    { label: 'Job description', done: jdDone },
    { label: 'Resume', done: resumeDone },
    { label: 'Compare', done: false },
  ];
  return (
    <ol className="flex items-center gap-2 text-sm sm:gap-3">
      {items.map(({ label, done }, index) => {
        const active = !done && items.slice(0, index).every((i) => i.done);
        return (
          <li key={label} className="flex items-center gap-2 sm:gap-3">
            {index > 0 && <span className={`h-px w-4 sm:w-10 ${items[index - 1].done ? 'bg-brand-400' : 'bg-slate-200'}`} />}
            <span
              className={`flex size-6 items-center justify-center rounded-full text-xs font-semibold transition ${
                done ? 'bg-brand-600 text-white' : active ? 'bg-brand-50 text-brand-700 ring-2 ring-brand-500' : 'bg-slate-100 text-slate-400'
              }`}
            >
              {done ? <Check className="size-3.5" /> : index + 1}
            </span>
            <span className={`hidden font-medium sm:inline ${done || active ? 'text-slate-900' : 'text-slate-400'}`}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

function PanelHeader({ number, icon: Icon, title, subtitle, done }) {
  return (
    <div className="card-header">
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
          <Icon className="size-5" />
        </span>
        <div>
          <h2 className="card-title">
            <span className="mr-1.5 text-slate-400">{number}.</span>
            {title}
          </h2>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
      </div>
      {done && (
        <span className="badge bg-emerald-50 text-emerald-700 ring-emerald-600/20">
          <Check className="size-3" /> Added
        </span>
      )}
    </div>
  );
}

const JD_TABS = [
  { value: 'upload', label: 'Upload', icon: Upload },
  { value: 'paste', label: 'Paste text', icon: ClipboardPaste },
  { value: 'saved', label: 'Saved', icon: FolderOpen },
];
const RESUME_TABS = [
  { value: 'upload', label: 'Upload', icon: Upload },
  { value: 'saved', label: 'Saved', icon: FolderOpen },
];

function Tabs({ tabs, value, onChange, disabled }) {
  return (
    <div className="inline-flex w-full rounded-lg bg-slate-100 p-1" role="tablist">
      {tabs.map(({ value: tab, label, icon: Icon, disabled: tabDisabled, title }) => (
        <button
          key={tab}
          type="button"
          role="tab"
          title={title}
          aria-selected={value === tab}
          disabled={disabled || tabDisabled}
          onClick={() => onChange(tab)}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-medium whitespace-nowrap transition disabled:cursor-not-allowed disabled:opacity-50 ${
            value === tab ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Icon className="hidden size-4 sm:block" /> {label}
        </button>
      ))}
    </div>
  );
}

/** Full-screen progress while the single AI request runs. */
function AnalysisOverlay({ step }) {
  const progress = ((step + 1) / STEPS.length) * 90;
  // Portal to <body> so the overlay also covers the sidebar.
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm" role="status" aria-live="polite">
      <div className="card w-full max-w-md animate-pop-in p-6 shadow-[var(--shadow-raised)] sm:p-8">
        <div className="flex items-center gap-4">
          <span className="relative flex size-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Sparkles className="size-6" />
            <span className="absolute inset-0 animate-ping rounded-xl bg-brand-400/20" />
          </span>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Analysing the match</h2>
            <p className="text-sm text-slate-500">This usually takes under 30 seconds.</p>
          </div>
        </div>

        <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-brand-600 transition-all duration-[1500ms] ease-out" style={{ width: `${progress}%` }} />
        </div>

        <ol className="mt-6 space-y-4">
          {STEPS.map(({ label, detail }, index) => {
            const done = index < step;
            const active = index === step;
            return (
              <li key={label} className="flex gap-3">
                <span
                  className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full ${
                    done ? 'bg-emerald-500 text-white' : active ? 'bg-brand-50 text-brand-600' : 'bg-slate-100 text-slate-300'
                  }`}
                >
                  {done ? <Check className="size-3.5" /> : active ? <Loader2 className="size-3.5 animate-spin" /> : <span className="size-1.5 rounded-full bg-current" />}
                </span>
                <div>
                  <p className={`text-sm font-medium ${done || active ? 'text-slate-900' : 'text-slate-400'}`}>{label}</p>
                  <p className={`text-xs ${active ? 'text-slate-500' : 'text-slate-400'}`}>{detail}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>,
    document.body,
  );
}

export default function NewComparison() {
  useDocumentTitle('New Comparison');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [step, setStep] = useState(0);

  // /compare?jdFrom=<id> or ?resumeFrom=<id> opens with that comparison's JD or resume picked.
  const jdFrom = searchParams.get('jdFrom');
  const resumeFrom = jdFrom ? null : searchParams.get('resumeFrom');

  const {
    control,
    register,
    handleSubmit,
    watch,
    setValue,
    trigger,
    formState: { errors, isValid, isSubmitting },
  } = useForm({
    resolver: yupResolver(schema),
    mode: 'onChange',
    defaultValues: {
      jdMode: jdFrom ? 'saved' : 'upload',
      resumeMode: resumeFrom ? 'saved' : 'upload',
      jdFromId: jdFrom,
      resumeFromId: resumeFrom,
      jdFile: null,
      jdText: '',
      resumeFile: null,
    },
  });

  // Saved inputs come from the URL, so check the form once on load.
  useEffect(() => {
    if (jdFrom || resumeFrom) trigger();
  }, [jdFrom, resumeFrom, trigger]);

  const jdMode = watch('jdMode');
  const resumeMode = watch('resumeMode');
  const jdFromId = watch('jdFromId');
  const resumeFromId = watch('resumeFromId');
  const setMode = (field, mode) => setValue(field, mode, { shouldValidate: true });

  const jdFile = watch('jdFile');
  const resumeFile = watch('resumeFile');
  const jdText = watch('jdText') ?? '';
  const jdTextLength = jdText.trim().length;
  const textIgnored = jdMode !== 'saved' && Boolean(jdFile) && jdTextLength > 0;
  const jdDone =
    jdMode === 'saved'
      ? Boolean(jdFromId)
      : jdFile
        ? !errors.jdFile
        : jdTextLength >= JD_TEXT_MIN && jdTextLength <= JD_TEXT_MAX;
  const resumeDone = resumeMode === 'saved' ? Boolean(resumeFromId) : Boolean(resumeFile) && !errors.resumeFile;
  // A comparison needs at least one new document, so only one side can be "saved".
  const onlyOneSaved = 'Pick a new document on one side: both cannot be saved ones';
  const jdTabs = JD_TABS.map((t) => (t.value === 'saved' && resumeMode === 'saved' ? { ...t, disabled: true, title: onlyOneSaved } : t));
  const resumeTabs = RESUME_TABS.map((t) => (t.value === 'saved' && jdMode === 'saved' ? { ...t, disabled: true, title: onlyOneSaved } : t));

  // One request does all the work, so the step text moves on a timer while we wait.
  useEffect(() => {
    if (!isSubmitting) return undefined;
    setStep(0);
    const timer = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), STEP_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [isSubmitting]);

  async function onSubmit(values) {
    try {
      const savedJd = values.jdMode === 'saved';
      const savedResume = values.resumeMode === 'saved';
      const comparison = await createComparison({
        jdFromId: savedJd ? values.jdFromId : null,
        jdFile: savedJd ? null : values.jdFile,
        jdText: savedJd || values.jdFile ? null : values.jdText.trim(),
        resumeFromId: savedResume ? values.resumeFromId : null,
        resumeFile: savedResume ? null : values.resumeFile,
      });
      toast.success('Comparison saved');
      navigate(`/comparisons/${comparison._id}`, { state: { comparison } });
    } catch (error) {
      toast.error(getErrorMessage(error, 'Comparison failed. Please try again.'));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6 pb-24">
      <PageHeader
        title="New Comparison"
        description="Add a job description and a resume. The AI checks every JD skill against the resume."
        actions={<StepTracker jdDone={jdDone} resumeDone={resumeDone} />}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left panel: Job Description */}
        <section className="card flex flex-col">
          <PanelHeader
            number={1}
            icon={Briefcase}
            title="Job description"
            subtitle="Upload, paste, or pick one you used before"
            done={jdDone}
          />
          <div className="flex flex-1 flex-col gap-4 p-5">
            <Tabs tabs={jdTabs} value={jdMode} onChange={(mode) => setMode('jdMode', mode)} disabled={isSubmitting} />

            {jdMode === 'saved' ? (
              <SavedPicker
                kind="jd"
                value={jdFromId}
                onChange={(id) => setValue('jdFromId', id, { shouldValidate: true })}
                disabled={isSubmitting}
              />
            ) : jdMode === 'upload' ? (
              <Controller
                name="jdFile"
                control={control}
                render={({ field }) => (
                  <FileDropzone
                    file={field.value}
                    onChange={field.onChange}
                    accept=".pdf,.docx,.txt"
                    hint="PDF, DOCX or TXT · up to 5 MB"
                    label="job description"
                    error={errors.jdFile?.message}
                    disabled={isSubmitting}
                  />
                )}
              />
            ) : (
              <div className="flex flex-1 flex-col">
                <textarea
                  {...register('jdText')}
                  rows={11}
                  disabled={isSubmitting}
                  placeholder="Paste the full job description here: role, responsibilities, required and preferred skills, experience and qualification…"
                  className={`input flex-1 resize-y leading-relaxed ${!jdFile && jdText.length > 0 && errors.jdText ? 'input-invalid' : ''}`}
                />
                <div className="mt-1.5 flex justify-between gap-4 text-xs">
                  <span className="font-medium text-red-600">{!jdFile && jdText.length > 0 ? errors.jdText?.message : ''}</span>
                  <span className={jdTextLength > JD_TEXT_MAX ? 'text-red-600' : jdTextLength >= JD_TEXT_MIN ? 'text-emerald-600' : 'text-slate-400'}>
                    {jdTextLength.toLocaleString()} / {JD_TEXT_MAX.toLocaleString()}
                  </span>
                </div>
              </div>
            )}

            {textIgnored && (
              <p className="flex items-start gap-2 rounded-lg bg-brand-50 p-3 text-xs leading-relaxed text-brand-800 ring-1 ring-inset ring-brand-100">
                <Info className="mt-0.5 size-4 shrink-0 text-brand-600" />
                You added both a file and pasted text. The uploaded file will be used and the pasted text ignored.
              </p>
            )}
          </div>
        </section>

        {/* Right panel: Resume */}
        <section className="card flex flex-col">
          <PanelHeader
            number={2}
            icon={UserRound}
            title="Resume"
            subtitle="Upload PDF or DOCX, or pick one you used before"
            done={resumeDone}
          />
          <div className="flex flex-1 flex-col gap-4 p-5">
            <Tabs tabs={resumeTabs} value={resumeMode} onChange={(mode) => setMode('resumeMode', mode)} disabled={isSubmitting} />

            {resumeMode === 'saved' ? (
              <SavedPicker
                kind="resume"
                value={resumeFromId}
                onChange={(id) => setValue('resumeFromId', id, { shouldValidate: true })}
                disabled={isSubmitting}
              />
            ) : (
              <Controller
                name="resumeFile"
                control={control}
                render={({ field }) => (
                  <FileDropzone
                    file={field.value}
                    onChange={field.onChange}
                    accept=".pdf,.docx"
                    hint="PDF or DOCX · up to 5 MB"
                    label="resume"
                    error={field.value ? errors.resumeFile?.message : undefined}
                    disabled={isSubmitting}
                  />
                )}
              />
            )}
            <div className="mt-auto flex items-start gap-3 rounded-lg bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600 ring-1 ring-inset ring-slate-100">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" />
              <p>
                One resume per comparison. Files are stored privately in your account, and any instructions written inside a
                document are ignored by the AI.
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Sticky action bar */}
      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-200/80 bg-white/90 backdrop-blur-md lg:left-64">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <p className="hidden text-sm text-slate-500 sm:block">
            {isValid ? (
              <span className="flex items-center gap-1.5 text-emerald-700">
                <Check className="size-4" /> Ready to compare
              </span>
            ) : (
              'Add a job description and a resume to continue.'
            )}
          </p>
          <button type="submit" className="btn btn-primary w-full px-6 py-2.5 sm:w-auto" disabled={!isValid || isSubmitting}>
            {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
            {isSubmitting ? `${STEPS[step].label}…` : 'Compare'}
          </button>
        </div>
      </div>

      {isSubmitting && <AnalysisOverlay step={step} />}
    </form>
  );
}
