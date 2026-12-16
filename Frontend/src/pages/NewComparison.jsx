import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import toast from 'react-hot-toast';
import { Briefcase, CheckCircle2, Info, Loader2, Sparkles, UserRound } from 'lucide-react';
import FileDropzone from '../components/FileDropzone.jsx';
import { createComparison } from '../api/comparisonApi.js';
import { getErrorMessage } from '../api/axios.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

const MAX_SIZE = 5 * 1024 * 1024;
const JD_TEXT_MIN = 200;
const JD_TEXT_MAX = 20000;
const STEPS = ['Reading JD', 'Checking skills', 'Scoring'];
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

const schema = yup.object({
  jdFile: fileRules(['pdf', 'docx', 'txt'], 'Job description'),
  jdText: yup
    .string()
    .trim()
    .when('jdFile', {
      is: (file) => !file,
      then: (s) =>
        s
          .required('Upload a JD file or paste the JD text')
          .min(JD_TEXT_MIN, `Paste at least ${JD_TEXT_MIN} characters`)
          .max(JD_TEXT_MAX, `Keep it under ${JD_TEXT_MAX.toLocaleString()} characters`),
      otherwise: (s) => s.notRequired(),
    }),
  resumeFile: fileRules(['pdf', 'docx'], 'Resume').required('Upload the resume'),
});

function PanelHeader({ icon: Icon, title, subtitle }) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <span className="flex size-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
        <Icon className="size-5" />
      </span>
      <div>
        <h2 className="font-semibold">{title}</h2>
        <p className="text-xs text-gray-500">{subtitle}</p>
      </div>
    </div>
  );
}

function ProgressSteps({ current }) {
  return (
    <ol className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm">
      {STEPS.map((step, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li key={step} className={`flex items-center gap-2 ${done || active ? 'text-brand-700' : 'text-gray-400'}`}>
            {done ? (
              <CheckCircle2 className="size-4" />
            ) : active ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <span className="size-4 rounded-full border-2 border-current" />
            )}
            {step}
          </li>
        );
      })}
    </ol>
  );
}

export default function NewComparison() {
  useDocumentTitle('New Comparison');
  const navigate = useNavigate();
  const [step, setStep] = useState(0);

  const {
    control,
    register,
    handleSubmit,
    watch,
    formState: { errors, isValid, isSubmitting },
  } = useForm({
    resolver: yupResolver(schema),
    mode: 'onChange',
    defaultValues: { jdFile: null, jdText: '', resumeFile: null },
  });

  const jdFile = watch('jdFile');
  const jdText = watch('jdText') ?? '';
  const textIgnored = Boolean(jdFile) && jdText.trim().length > 0;

  // One request does all the work, so the step text moves on a timer while we wait.
  useEffect(() => {
    if (!isSubmitting) return undefined;
    setStep(0);
    const timer = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), STEP_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [isSubmitting]);

  async function onSubmit(values) {
    try {
      const comparison = await createComparison({
        jdFile: values.jdFile,
        jdText: values.jdFile ? null : values.jdText.trim(),
        resumeFile: values.resumeFile,
      });
      toast.success('Comparison saved');
      navigate(`/comparisons/${comparison._id}`, { state: { comparison } });
    } catch (error) {
      toast.error(getErrorMessage(error, 'Comparison failed. Please try again.'));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">New Comparison</h1>
        <p className="text-sm text-gray-500">Add a job description and a resume. AI checks every JD skill against the resume.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left panel: Job Description */}
        <section className="card p-5">
          <PanelHeader icon={Briefcase} title="Job Description" subtitle="Upload a PDF, DOCX or TXT, or paste the text" />

          <Controller
            name="jdFile"
            control={control}
            render={({ field }) => (
              <FileDropzone
                file={field.value}
                onChange={field.onChange}
                accept=".pdf,.docx,.txt"
                hint="PDF, DOCX or TXT · max 5 MB"
                error={errors.jdFile?.message}
                disabled={isSubmitting}
              />
            )}
          />

          <div className="my-4 flex items-center gap-3 text-xs font-medium uppercase text-gray-400">
            <span className="h-px flex-1 bg-gray-200" /> or paste text <span className="h-px flex-1 bg-gray-200" />
          </div>

          <textarea
            {...register('jdText')}
            rows={9}
            disabled={isSubmitting}
            placeholder="Paste the job description here…"
            className={`input resize-y ${jdFile ? 'opacity-60' : ''}`}
          />
          <div className="mt-1 flex justify-between gap-4 text-xs">
            <span className="text-red-600">{!jdFile && jdText.length > 0 ? errors.jdText?.message : ''}</span>
            <span className={jdText.trim().length > JD_TEXT_MAX ? 'text-red-600' : 'text-gray-400'}>
              {jdText.trim().length.toLocaleString()} / {JD_TEXT_MAX.toLocaleString()}
            </span>
          </div>

          {textIgnored && (
            <p className="mt-3 flex items-start gap-2 rounded-lg bg-brand-50 p-3 text-xs text-brand-700">
              <Info className="mt-0.5 size-4 shrink-0" />
              Both a file and text were given. The uploaded file will be used and the pasted text ignored.
            </p>
          )}
        </section>

        {/* Right panel: Resume */}
        <section className="card p-5">
          <PanelHeader icon={UserRound} title="Resume" subtitle="Upload the candidate’s resume" />
          <Controller
            name="resumeFile"
            control={control}
            render={({ field }) => (
              <FileDropzone
                file={field.value}
                onChange={field.onChange}
                accept=".pdf,.docx"
                hint="PDF or DOCX · max 5 MB"
                error={field.value ? errors.resumeFile?.message : undefined}
                disabled={isSubmitting}
              />
            )}
          />
          <p className="mt-4 text-xs text-gray-500">
            One resume per comparison. Any instructions written inside the documents are ignored by the AI.
          </p>
        </section>
      </div>

      <div className="card flex flex-col items-center gap-4 p-5">
        {isSubmitting && <ProgressSteps current={step} />}
        <button type="submit" className="btn btn-primary w-full px-8 py-2.5 sm:w-auto" disabled={!isValid || isSubmitting}>
          {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
          {isSubmitting ? `${STEPS[step]}…` : 'Compare'}
        </button>
        {!isSubmitting && !isValid && (
          <p className="text-xs text-gray-500">Add a job description and a resume to enable Compare.</p>
        )}
      </div>
    </form>
  );
}
