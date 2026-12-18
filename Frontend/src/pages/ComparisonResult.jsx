import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Briefcase,
  Building2,
  CalendarClock,
  Download,
  FileSearch,
  FileUser,
  FilePlus2,
  GraduationCap,
  Info,
  Lightbulb,
  Mail,
  Phone,
  Sparkles,
  Trash2,
  UserRound,
  UserRoundPlus,
} from 'lucide-react';
import ScoreRing from '../components/ScoreRing.jsx';
import VerdictBadge from '../components/VerdictBadge.jsx';
import SkillChip, { STATUS_STYLES } from '../components/SkillChip.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Avatar from '../components/Avatar.jsx';
import IconAction from '../components/IconAction.jsx';
import { deleteComparison, getComparison } from '../api/comparisonApi.js';
import { getErrorMessage } from '../api/axios.js';
import {
  EXPERIENCE_FIT_LABELS,
  QUALIFICATION_FIT_LABELS,
  VERDICT_STYLES,
  formatDate,
  formatExperienceRange,
  formatYears,
  orDash,
  scoreColor,
} from '../utils/format.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

const VERDICT_COPY = {
  'Strong Match': 'Covers the core requirements well. A good candidate to move forward.',
  'Average Match': 'Meets part of the requirements. Worth a closer look at the gaps.',
  'Weak Match': 'Misses key requirements for this role.',
};

const FIT_TONE = {
  match: 'text-emerald-700 bg-emerald-50',
  meets: 'text-emerald-700 bg-emerald-50',
  not_required: 'text-slate-600 bg-slate-100',
  over: 'text-amber-700 bg-amber-50',
  related: 'text-amber-700 bg-amber-50',
  under: 'text-rose-700 bg-rose-50',
  does_not_meet: 'text-rose-700 bg-rose-50',
};

const QUALIFICATION_SHORT = {
  meets: 'Meets',
  related: 'Related',
  does_not_meet: 'Not met',
  not_required: 'Not required',
};

const SKILL_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'matched', label: 'Matched' },
  { key: 'close', label: 'Similar / partial' },
  { key: 'missing', label: 'Missing' },
];

const matchesFilter = (skill, filter) =>
  filter === 'all' ||
  (filter === 'close' ? skill.status === 'similar' || skill.status === 'partial' : skill.status === filter);

/** The score cap rule, explained when it lowered this score. */
function capNote(result) {
  const missingRequired = result.skills.filter((s) => s.type === 'required' && s.status === 'missing').length;
  const cap = missingRequired >= 2 ? 45 : missingRequired === 1 ? 65 : null;
  const uncapped = Math.round(0.6 * result.skillScore + 0.25 * result.experienceScore + 0.15 * result.qualificationScore);
  if (!cap || result.score !== cap || uncapped <= cap) return null;
  return `Capped at ${cap} because ${missingRequired} required skill${missingRequired > 1 ? 's are' : ' is'} missing (would otherwise be about ${uncapped}).`;
}

function SubScore({ label, value, weight }) {
  const points = Math.round(value * weight);
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-2 text-sm">
        <span className="font-medium text-slate-700">
          {label}
          <span className="ml-1.5 text-xs font-normal text-slate-400">{Math.round(weight * 100)}% weight</span>
        </span>
        <span className="text-xs text-slate-400">
          <span className="font-display text-sm font-semibold text-slate-900">{value}</span> /100 · +{points} pts
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${value}%`, background: scoreColor(value) }} />
      </div>
    </div>
  );
}

function FactTile({ label, value, sub, tone }) {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-white p-4">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 font-display text-xl font-semibold text-slate-900">{value}</p>
      {sub && <span className={`mt-1.5 inline-block rounded-md px-1.5 py-0.5 text-xs font-medium ${tone ?? 'bg-slate-100 text-slate-600'}`}>{sub}</span>}
    </div>
  );
}

function DetailRow({ icon: Icon, label, value, href }) {
  const content = orDash(value);
  return (
    <div className="flex items-start gap-3 py-2.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-slate-400" />
      <dt className="w-28 shrink-0 text-sm text-slate-500">{label}</dt>
      <dd className="min-w-0 text-sm font-medium break-words text-slate-900">
        {href && value ? <a href={href} className="text-brand-600 hover:underline">{content}</a> : content}
      </dd>
    </div>
  );
}

function ResultSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="skeleton h-4 w-24" />
        <div className="skeleton h-8 w-80" />
      </div>
      <div className="card grid gap-8 p-6 lg:grid-cols-12">
        <div className="skeleton mx-auto size-44 rounded-full lg:col-span-4" />
        <div className="space-y-5 lg:col-span-8">
          {[1, 2, 3].map((i) => <div key={i} className="skeleton h-5 w-full" />)}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-4">
        {[1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-24 rounded-xl" />)}
      </div>
      <div className="skeleton h-64 rounded-xl" />
    </div>
  );
}

export default function ComparisonResult() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const passed = location.state?.comparison;

  const [comparison, setComparison] = useState(passed?._id === id ? passed : null);
  const [loading, setLoading] = useState(!comparison);
  const [notFound, setNotFound] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [skillFilter, setSkillFilter] = useState('all');

  useDocumentTitle(comparison?.candidate?.name ? `${comparison.candidate.name} · Result` : 'Result');

  useEffect(() => {
    if (comparison?._id === id) return;
    setLoading(true);
    getComparison(id)
      .then(setComparison)
      .catch((error) => {
        if (error.response?.status === 404) setNotFound(true);
        else toast.error(getErrorMessage(error, 'Could not load the comparison'));
      })
      .finally(() => setLoading(false));
  }, [id, comparison?._id]);

  async function handleDelete() {
    setDeleting(true);
    try {
      await deleteComparison(id);
      toast.success('Comparison deleted');
      navigate('/history', { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not delete'));
      setDeleting(false);
      setConfirmOpen(false);
    }
  }

  async function handleDownload() {
    const { downloadReport } = await import('../utils/pdfReport.js');
    downloadReport(comparison);
  }

  if (loading) return <ResultSkeleton />;

  if (notFound || !comparison) {
    return (
      <div className="card flex flex-col items-center p-12 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
          <Info className="size-6" />
        </span>
        <h1 className="mt-4 text-lg font-semibold">Comparison not found</h1>
        <p className="mt-1 text-sm text-slate-500">It may have been deleted, or it belongs to another account.</p>
        <Link to="/history" className="btn btn-primary mt-6">Back to History</Link>
      </div>
    );
  }

  const { jd, candidate, result } = comparison;
  const required = result.skills.filter((s) => s.type === 'required');
  const requiredMatched = required.filter((s) => s.status === 'matched' || s.status === 'similar').length;
  const missingRequired = required.filter((s) => s.status === 'missing').length;
  const counts = {
    all: result.skills.length,
    matched: result.skills.filter((s) => s.status === 'matched').length,
    close: result.skills.filter((s) => s.status === 'similar' || s.status === 'partial').length,
    missing: result.skills.filter((s) => s.status === 'missing').length,
  };
  const visibleSkills = result.skills
    .filter((s) => matchesFilter(s, skillFilter))
    .sort((a, b) => (a.type === b.type ? 0 : a.type === 'required' ? -1 : 1));
  const cap = capNote(result);
  const verdictStyle = VERDICT_STYLES[result.verdict];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <Link to="/history" className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
            <ArrowLeft className="size-4" /> Back to History
          </Link>
          <div className="flex items-center gap-4">
            <Avatar name={candidate.name} size="lg" />
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-semibold text-slate-900 sm:text-[28px]">{orDash(candidate.name)}</h1>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-slate-500">
                <span>
                  for <span className="font-medium text-slate-700">{orDash(jd.title)}</span>
                  {jd.company && <> at <span className="font-medium text-slate-700">{jd.company}</span></>}
                </span>
                <span className="inline-flex items-center gap-1"><CalendarClock className="size-3.5" />{formatDate(comparison.createdAt)}</span>
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <IconAction icon={FileUser} label="View resume" tone="blue" href={candidate.file.url} />
          {jd.file?.url && <IconAction icon={FileSearch} label="View JD" tone="violet" href={jd.file.url} />}
          <IconAction icon={Download} label="Download report" tone="green" onClick={handleDownload} />
          <span className="mx-0.5 h-6 w-px bg-slate-200" aria-hidden="true" />
          {/* Compare again, reusing this JD or this resume */}
          <IconAction icon={UserRoundPlus} label="New resume, same JD" tone="amber" to={`/compare?jdFrom=${comparison._id}`} />
          <IconAction icon={FilePlus2} label="New JD, same resume" tone="sky" to={`/compare?resumeFrom=${comparison._id}`} />
          <span className="mx-0.5 h-6 w-px bg-slate-200" aria-hidden="true" />
          <IconAction icon={Trash2} label="Delete comparison" tone="red" onClick={() => setConfirmOpen(true)} />
        </div>
      </div>

      {/* Score hero */}
      <section className="card overflow-hidden">
        <div className="grid lg:grid-cols-12">
          <div className="relative flex flex-col items-center justify-center gap-4 border-b border-slate-100 bg-gradient-to-b from-slate-50 to-white p-8 lg:col-span-4 lg:border-r lg:border-b-0">
            <div className="absolute inset-0 bg-grid opacity-50 [mask-image:radial-gradient(circle,black,transparent_70%)]" />
            <div className="relative flex flex-col items-center gap-4">
              <ScoreRing score={result.score} />
              <VerdictBadge verdict={result.verdict} large />
            </div>
          </div>
          <div className="space-y-6 p-6 sm:p-8 lg:col-span-8">
            <div>
              <p className="eyebrow">Match score</p>
              <p className="mt-1.5 text-lg font-medium text-slate-900">{VERDICT_COPY[result.verdict]}</p>
              {cap && (
                <p className={`mt-3 flex items-start gap-2 rounded-lg p-3 text-sm ${verdictStyle?.soft ?? 'bg-slate-50 text-slate-600'}`}>
                  <Info className="mt-0.5 size-4 shrink-0" /> {cap}
                </p>
              )}
            </div>
            <div className="space-y-5">
              <SubScore label="Skills" value={result.skillScore} weight={0.6} />
              <SubScore label="Experience" value={result.experienceScore} weight={0.25} />
              <SubScore label="Qualification" value={result.qualificationScore} weight={0.15} />
            </div>
            <p className="text-xs text-slate-400">
              Score = 60% skills + 25% experience + 15% qualification. The AI judges each skill; HireLens calculates the score.
            </p>
          </div>
        </div>
      </section>

      {/* Key facts */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <FactTile label="Required skills met" value={`${requiredMatched} / ${required.length}`} sub="Matched or similar" />
        <FactTile
          label="Required skills missing"
          value={missingRequired}
          sub={missingRequired ? 'Caps the score' : 'None missing'}
          tone={missingRequired ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}
        />
        <FactTile
          label="Experience"
          value={formatYears(candidate.totalExperienceYears)}
          sub={`${EXPERIENCE_FIT_LABELS[result.experienceFit]} · needs ${formatExperienceRange(jd.experienceMin, jd.experienceMax)}`}
          tone={FIT_TONE[result.experienceFit]}
        />
        <FactTile
          label="Qualification"
          value={QUALIFICATION_SHORT[result.qualificationFit] ?? '—'}
          sub={QUALIFICATION_FIT_LABELS[result.qualificationFit]}
          tone={FIT_TONE[result.qualificationFit]}
        />
      </div>

      {/* Skills */}
      <section className="card">
        <div className="card-header flex-col items-start sm:flex-row sm:items-center">
          <div>
            <h2 className="card-title">Skill analysis</h2>
            <p className="text-xs text-slate-500">Every skill from the job description, checked against the resume.</p>
          </div>
          <div className="inline-flex max-w-full overflow-x-auto rounded-lg bg-slate-100 p-1" role="tablist">
            {SKILL_FILTERS.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={skillFilter === key}
                onClick={() => setSkillFilter(key)}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition ${
                  skillFilter === key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {label}
                <span className="rounded bg-slate-200/70 px-1.5 text-[10px] text-slate-600">{counts[key]}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-5 p-5">
          <div className="flex flex-wrap gap-2">
            {visibleSkills.length ? (
              visibleSkills.map((s) => <SkillChip key={`${s.type}-${s.skill}`} skill={s} />)
            ) : (
              <p className="text-sm text-slate-400">No skills in this group.</p>
            )}
          </div>

          {visibleSkills.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-slate-200/80">
              <table className="w-full text-left text-sm">
                <thead className="hidden bg-slate-50/80 text-xs text-slate-500 sm:table-header-group">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Skill</th>
                    <th className="px-4 py-2.5 font-medium">Status</th>
                    <th className="px-4 py-2.5 font-medium">Evidence from resume</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleSkills.map((s) => {
                    const style = STATUS_STYLES[s.status];
                    return (
                      <tr key={`${s.type}-${s.skill}`} className="flex flex-col gap-1.5 px-4 py-3 sm:table-row sm:p-0">
                        <td className="sm:px-4 sm:py-3">
                          <span className="font-medium text-slate-900">{s.skill}</span>
                          <span className={`ml-2 text-[11px] font-medium uppercase ${s.type === 'required' ? 'text-brand-600' : 'text-slate-400'}`}>
                            {s.type}
                          </span>
                        </td>
                        <td className="sm:px-4 sm:py-3">
                          <span className={`badge ${style.chip}`}>{style.label}</span>
                        </td>
                        <td className="text-slate-600 sm:px-4 sm:py-3">
                          {s.evidence ? <span className="italic">“{s.evidence}”</span> : <span className="text-slate-400">Not found in the resume</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* AI summary (full width) */}
      <section className="card p-6">
        <div className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
            <Sparkles className="size-4" />
          </span>
          <h2 className="card-title">AI summary</h2>
        </div>
        <p className="mt-4 text-[15px] leading-relaxed text-slate-700">{result.summary || '—'}</p>

        {result.suggestions.length > 0 && (
          <div className="mt-6 rounded-xl bg-amber-50/60 p-5 ring-1 ring-inset ring-amber-100">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Lightbulb className="size-4 text-amber-500" /> What the candidate could add or learn
            </h3>
            <ol className="mt-3 space-y-2.5">
              {result.suggestions.map((s, index) => (
                <li key={s} className="flex gap-3 text-sm text-slate-700">
                  <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-white font-display text-[11px] font-semibold text-amber-600 ring-1 ring-amber-200">
                    {index + 1}
                  </span>
                  {s}
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>

      {/* Candidate and job details, side by side */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="card h-full p-5">
          <h2 className="card-title mb-2 flex items-center gap-2">
            <UserRound className="size-4 text-brand-600" /> Candidate
          </h2>
          <dl className="divide-y divide-slate-100">
            <DetailRow icon={Mail} label="Email" value={candidate.email} href={`mailto:${candidate.email}`} />
            <DetailRow icon={Phone} label="Phone" value={candidate.phone} href={`tel:${candidate.phone}`} />
            <DetailRow icon={Briefcase} label="Current role" value={candidate.currentRole} />
            <DetailRow icon={CalendarClock} label="Experience" value={formatYears(candidate.totalExperienceYears)} />
            <DetailRow icon={GraduationCap} label="Qualification" value={candidate.qualification} />
          </dl>
        </section>

        <section className="card h-full p-5">
          <h2 className="card-title mb-2 flex items-center gap-2">
            <Briefcase className="size-4 text-brand-600" /> Job description
          </h2>
          <dl className="divide-y divide-slate-100">
            <DetailRow icon={Briefcase} label="Title" value={jd.title} />
            <DetailRow icon={Building2} label="Company" value={jd.company} />
            <DetailRow icon={CalendarClock} label="Experience" value={formatExperienceRange(jd.experienceMin, jd.experienceMax)} />
            <DetailRow icon={GraduationCap} label="Qualification" value={jd.qualification} />
          </dl>
        </section>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this comparison?"
        message="The result and both uploaded files will be permanently deleted. This cannot be undone."
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
        loading={deleting}
      />
    </div>
  );
}
