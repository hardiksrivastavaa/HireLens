import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Briefcase, Download, ExternalLink, Lightbulb, Trash2, UserRound } from 'lucide-react';
import ScoreRing from '../components/ScoreRing.jsx';
import VerdictBadge from '../components/VerdictBadge.jsx';
import SkillChip from '../components/SkillChip.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { deleteComparison, getComparison } from '../api/comparisonApi.js';
import { getErrorMessage } from '../api/axios.js';
import {
  EXPERIENCE_FIT_LABELS,
  QUALIFICATION_FIT_LABELS,
  formatDate,
  formatExperienceRange,
  formatYears,
  orDash,
  scoreColor,
} from '../utils/format.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

function SubScoreBar({ label, value, weight }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span className="font-medium text-gray-700">
          {label} <span className="text-xs font-normal text-gray-400">({weight})</span>
        </span>
        <span className="font-semibold">{value}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-gray-100">
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${value}%`, background: scoreColor(value) }} />
      </div>
    </div>
  );
}

function InfoCard({ icon: Icon, title, rows }) {
  return (
    <section className="card p-5">
      <h2 className="mb-4 flex items-center gap-2 font-semibold">
        <Icon className="size-5 text-brand-600" /> {title}
      </h2>
      <dl className="space-y-2.5 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex gap-4">
            <dt className="w-28 shrink-0 text-gray-500">{label}</dt>
            <dd className="min-w-0 break-words font-medium text-gray-900">{orDash(value)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function SkillGroup({ title, skills, empty }) {
  return (
    <div>
      <h3 className="mb-2 text-sm font-medium text-gray-700">
        {title} <span className="text-gray-400">({skills.length})</span>
      </h3>
      {skills.length ? (
        <div className="flex flex-wrap gap-2">
          {skills.map((s) => <SkillChip key={`${s.type}-${s.skill}`} skill={s} />)}
        </div>
      ) : (
        <p className="text-sm text-gray-400">{empty}</p>
      )}
    </div>
  );
}

function ResultSkeleton() {
  return (
    <div className="space-y-6">
      <div className="skeleton h-8 w-64" />
      <div className="card flex flex-col items-center gap-6 p-6 md:flex-row">
        <div className="skeleton size-40 rounded-full" />
        <div className="w-full flex-1 space-y-4">
          {[1, 2, 3].map((i) => <div key={i} className="skeleton h-4 w-full" />)}
        </div>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="skeleton h-48 rounded-xl" />
        <div className="skeleton h-48 rounded-xl" />
      </div>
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

  if (loading) return <ResultSkeleton />;

  if (notFound || !comparison) {
    return (
      <div className="card p-10 text-center">
        <h1 className="text-lg font-semibold">Comparison not found</h1>
        <p className="mt-1 text-sm text-gray-500">It may have been deleted.</p>
        <Link to="/history" className="btn btn-primary mt-5">Back to History</Link>
      </div>
    );
  }

  const { jd, candidate, result } = comparison;
  const matched = result.skills.filter((s) => s.status === 'matched');
  const close = result.skills.filter((s) => s.status === 'similar' || s.status === 'partial');
  const missing = result.skills
    .filter((s) => s.status === 'missing')
    .sort((a, b) => (a.type === b.type ? 0 : a.type === 'required' ? -1 : 1));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <Link to="/history" className="mb-2 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
            <ArrowLeft className="size-4" /> History
          </Link>
          <h1 className="text-2xl font-semibold">
            {orDash(candidate.name)} <span className="font-normal text-gray-400">for</span> {orDash(jd.title)}
          </h1>
          <p className="text-sm text-gray-500">{formatDate(comparison.createdAt)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={candidate.file.url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
            <ExternalLink className="size-4" /> View resume
          </a>
          {jd.file?.url && (
            <a href={jd.file.url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
              <ExternalLink className="size-4" /> View JD
            </a>
          )}
          <button className="btn btn-secondary" onClick={async () => (await import('../utils/pdfReport.js')).downloadReport(comparison)}>
            <Download className="size-4" /> Download report
          </button>
          <button className="btn btn-danger" onClick={() => setConfirmOpen(true)}>
            <Trash2 className="size-4" /> Delete
          </button>
        </div>
      </div>

      {/* Score */}
      <section className="card flex flex-col items-center gap-8 p-6 md:flex-row">
        <div className="flex flex-col items-center gap-3">
          <ScoreRing score={result.score} />
          <VerdictBadge verdict={result.verdict} large />
        </div>
        <div className="w-full flex-1 space-y-4">
          <SubScoreBar label="Skills" value={result.skillScore} weight="60%" />
          <SubScoreBar label="Experience" value={result.experienceScore} weight="25%" />
          <SubScoreBar label="Qualification" value={result.qualificationScore} weight="15%" />
          <p className="rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">
            <span className="font-medium">Experience:</span> Required {formatExperienceRange(jd.experienceMin, jd.experienceMax)} ·
            Candidate {formatYears(candidate.totalExperienceYears)} · {EXPERIENCE_FIT_LABELS[result.experienceFit]}
          </p>
        </div>
      </section>

      {/* Skills */}
      <section className="card space-y-5 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold">Skills</h2>
          <p className="text-xs text-gray-500">Hover or tap a skill to see the evidence from the resume.</p>
        </div>
        <SkillGroup title="Matched" skills={matched} empty="No skills clearly matched." />
        <SkillGroup title="Similar or partial" skills={close} empty="None." />
        <SkillGroup title="Missing" skills={missing} empty="Nothing missing." />
      </section>

      {/* Cards */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <InfoCard
          icon={UserRound}
          title="Candidate"
          rows={[
            ['Name', candidate.name],
            ['Email', candidate.email],
            ['Phone', candidate.phone],
            ['Current role', candidate.currentRole],
            ['Experience', formatYears(candidate.totalExperienceYears)],
            ['Qualification', candidate.qualification],
          ]}
        />
        <InfoCard
          icon={Briefcase}
          title="Job Description"
          rows={[
            ['Title', jd.title],
            ['Company', jd.company],
            ['Experience', formatExperienceRange(jd.experienceMin, jd.experienceMax)],
            ['Qualification', jd.qualification],
            ['Qualification fit', QUALIFICATION_FIT_LABELS[result.qualificationFit]],
          ]}
        />
      </div>

      {/* Summary */}
      <section className="card p-5">
        <h2 className="mb-2 font-semibold">Summary</h2>
        <p className="text-sm leading-relaxed text-gray-700">{result.summary || '—'}</p>
        {result.suggestions.length > 0 && (
          <>
            <h3 className="mb-2 mt-5 flex items-center gap-2 text-sm font-semibold">
              <Lightbulb className="size-4 text-amber-500" /> Suggestions for the candidate
            </h3>
            <ul className="list-disc space-y-1 pl-5 text-sm text-gray-700">
              {result.suggestions.map((s) => <li key={s}>{s}</li>)}
            </ul>
          </>
        )}
      </section>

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
