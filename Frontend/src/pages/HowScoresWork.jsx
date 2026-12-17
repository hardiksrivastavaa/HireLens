import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Calculator,
  FileSearch,
  GraduationCap,
  Info,
  ListChecks,
  ShieldAlert,
  Sparkles,
  Target,
} from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import VerdictBadge from '../components/VerdictBadge.jsx';
import { STATUS_STYLES } from '../components/SkillChip.jsx';
import { VERDICT_STYLES, verdictForScore } from '../utils/format.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

/*
 * These values mirror Backend/src/utils/scoreCalculator.js, which is where the
 * real score is calculated. If you change the formula there, update this page too.
 */
const WEIGHTS = { skills: 60, experience: 25, qualification: 15 };
const SKILL_POINTS = { matched: 1, similar: 0.75, partial: 0.5, missing: 0 };
const CAPS = { oneMissing: 65, twoOrMoreMissing: 45 };

const PILLARS = [
  {
    key: 'skills',
    label: 'Skills',
    icon: ListChecks,
    bar: 'bg-brand-600',
    soft: 'bg-brand-50 text-brand-600',
    text: 'How many of the JD skills the resume shows.',
  },
  {
    key: 'experience',
    label: 'Experience',
    icon: Briefcase,
    bar: 'bg-violet-500',
    soft: 'bg-violet-50 text-violet-600',
    text: 'Years of experience against the JD range.',
  },
  {
    key: 'qualification',
    label: 'Qualification',
    icon: GraduationCap,
    bar: 'bg-emerald-500',
    soft: 'bg-emerald-50 text-emerald-600',
    text: 'Degree or certificate the JD asks for.',
  },
];

const SKILL_ROWS = [
  { status: 'matched', meaning: 'The resume shows this skill' },
  { status: 'similar', meaning: 'A close equivalent, e.g. MySQL for PostgreSQL' },
  { status: 'partial', meaning: 'Some exposure, but not enough' },
  { status: 'missing', meaning: 'No evidence in the resume' },
];

const EXPERIENCE_ROWS = [
  { case: 'Within the JD range (or up to 2 years over)', score: 100 },
  { case: 'The JD gives no experience requirement', score: 100 },
  { case: 'More than 2 years over the maximum', score: 85 },
  { case: 'Up to 1 year short of the minimum', score: 70 },
  { case: 'More than 1 year short of the minimum', score: 30 },
];

const QUALIFICATION_ROWS = [
  { case: 'Meets the requirement', score: 100 },
  { case: 'The JD asks for no qualification', score: 100 },
  { case: 'Related field or level', score: 60 },
  { case: 'Does not meet the requirement', score: 20 },
];

const VERDICT_BANDS = [
  { verdict: 'Strong Match', range: '75 – 100', width: 26, text: 'Fits the role well. Worth an interview.' },
  { verdict: 'Average Match', range: '50 – 74', width: 25, text: 'Meets part of it. Review the gaps.' },
  { verdict: 'Weak Match', range: '0 – 49', width: 49, text: 'Misses key requirements.' },
];

// Worked example, calculated with the same rules as the backend.
const EXAMPLE_SKILLS = [
  { skill: 'React', type: 'required', status: 'matched' },
  { skill: 'JavaScript', type: 'required', status: 'matched' },
  { skill: 'TypeScript', type: 'required', status: 'partial' },
  { skill: 'PostgreSQL', type: 'required', status: 'similar' },
  { skill: 'Docker', type: 'preferred', status: 'matched' },
  { skill: 'GraphQL', type: 'preferred', status: 'missing' },
];
const weightOf = (type) => (type === 'required' ? 2 : 1);
const exampleEarned = EXAMPLE_SKILLS.reduce((sum, s) => sum + SKILL_POINTS[s.status] * weightOf(s.type), 0);
const exampleMax = EXAMPLE_SKILLS.reduce((sum, s) => sum + weightOf(s.type), 0);
const EXAMPLE = {
  skills: Math.round((exampleEarned / exampleMax) * 100),
  experience: 100, // 3.5 years for a 2–4 year role
  qualification: 100, // B.Tech in CS, as asked
};
const exampleScore = Math.round(
  (WEIGHTS.skills * EXAMPLE.skills + WEIGHTS.experience * EXAMPLE.experience + WEIGHTS.qualification * EXAMPLE.qualification) / 100,
);

const NOTES = [
  'The same verdicts always give the same score: there is no randomness in the maths.',
  'If the resume does not state total experience, it counts as 0 years.',
  'If the JD lists no skills, the skills part scores 100, since nothing can be missing.',
  'Each verdict comes with a quote from the resume, so you can check the AI’s reasoning.',
];

function SectionCard({ icon: Icon, iconClass, title, weight, children }) {
  return (
    <section className="card flex min-w-0 flex-col p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className={`flex size-9 items-center justify-center rounded-lg ${iconClass}`}>
            <Icon className="size-[18px]" />
          </span>
          <h2 className="card-title">{title}</h2>
        </div>
        <span className="font-display text-sm font-semibold text-slate-400">{weight}%</span>
      </div>
      <div className="mt-4 flex-1">{children}</div>
    </section>
  );
}

function ScoreTable({ rows }) {
  return (
    <ul className="divide-y divide-slate-100 text-sm">
      {rows.map((row) => (
        <li key={row.case} className="flex items-center justify-between gap-4 py-2.5">
          <span className="text-slate-600">{row.case}</span>
          <span className="shrink-0 font-display font-semibold text-slate-900">{row.score}</span>
        </li>
      ))}
    </ul>
  );
}

export default function HowScoresWork() {
  useDocumentTitle('How scores work');

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Scoring guide"
        title="How scores work"
        description="The AI reads the documents and judges each skill. HireLens then calculates the score with a fixed formula, so the AI never picks the number."
      />

      {/* Formula */}
      <section className="card overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-5">
          <div className="min-w-0 border-b border-slate-100 p-5 sm:p-8 lg:col-span-3 lg:border-r lg:border-b-0">
            <p className="eyebrow">The formula</p>
            <p className="mt-3 font-display text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
              Score = <span className="text-brand-600">60%</span> Skills + <span className="text-violet-600">25%</span>{' '}
              Experience + <span className="text-emerald-600">15%</span> Qualification
            </p>
            <p className="mt-2 text-sm text-slate-500">Each part is scored from 0 to 100, then weighted and rounded to a whole number.</p>

            {/* Stacked weight bar */}
            <div className="mt-6 flex h-3 overflow-hidden rounded-full">
              {PILLARS.map((p) => (
                <div key={p.key} className={p.bar} style={{ width: `${WEIGHTS[p.key]}%` }} />
              ))}
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {PILLARS.map(({ key, label, icon: Icon, soft, text }) => (
                <div key={key} className="rounded-xl border border-slate-100 p-4">
                  <div className="flex items-center justify-between">
                    <span className={`flex size-8 items-center justify-center rounded-lg ${soft}`}>
                      <Icon className="size-4" />
                    </span>
                    <span className="font-display text-lg font-semibold text-slate-900">{WEIGHTS[key]}%</span>
                  </div>
                  <p className="mt-3 text-sm font-semibold text-slate-900">{label}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{text}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Who does what */}
          <div className="min-w-0 bg-slate-50/60 p-5 sm:p-8 lg:col-span-2">
            <p className="eyebrow">Who does what</p>
            <ol className="mt-4 space-y-5">
              {[
                { icon: FileSearch, title: 'The AI reads', text: 'It pulls the skills, experience and qualification out of the JD and the resume.' },
                { icon: Sparkles, title: 'The AI judges', text: 'Each JD skill gets a verdict (matched, similar, partial or missing) with a quote as evidence.' },
                { icon: Calculator, title: 'HireLens calculates', text: 'The verdicts go through the formula on this page. The AI never sets the score.' },
              ].map(({ icon: Icon, title, text }, index) => (
                <li key={title} className="flex gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white text-brand-600 ring-1 ring-slate-200">
                    <Icon className="size-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      <span className="mr-1.5 text-slate-400">{index + 1}.</span>
                      {title}
                    </p>
                    <p className="mt-0.5 text-sm leading-relaxed text-slate-500">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* The three parts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <SectionCard icon={ListChecks} iconClass="bg-brand-50 text-brand-600" title="Skills" weight={WEIGHTS.skills}>
          <ul className="space-y-2.5">
            {SKILL_ROWS.map(({ status, meaning }) => {
              const { chip, icon: Icon, label } = STATUS_STYLES[status];
              return (
                <li key={status} className="flex items-center gap-3 text-sm">
                  <span className={`inline-flex w-24 shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium ring-1 ring-inset ${chip}`}>
                    <Icon className="size-3" strokeWidth={2.5} /> {label}
                  </span>
                  <span className="min-w-0 flex-1 text-slate-600">{meaning}</span>
                  <span className="shrink-0 font-display font-semibold text-slate-900">{SKILL_POINTS[status]}</span>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
            <strong className="text-slate-900">Required skills count twice</strong> as much as preferred ones. The skills part is the points
            earned divided by the points possible.
          </p>
        </SectionCard>

        <SectionCard icon={Briefcase} iconClass="bg-violet-50 text-violet-600" title="Experience" weight={WEIGHTS.experience}>
          <ScoreTable rows={EXPERIENCE_ROWS} />
        </SectionCard>

        <SectionCard icon={GraduationCap} iconClass="bg-emerald-50 text-emerald-600" title="Qualification" weight={WEIGHTS.qualification}>
          <ScoreTable rows={QUALIFICATION_ROWS} />
        </SectionCard>
      </div>

      {/* Caps + verdicts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="card min-w-0 p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
              <ShieldAlert className="size-[18px]" />
            </span>
            <h2 className="card-title">Missing required skills cap the score</h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            A candidate strong in everything else can still lack a core skill. To keep that from hiding, the final score is limited:
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-rose-50/60 p-4 ring-1 ring-inset ring-rose-100">
              <p className="text-xs font-medium text-rose-700">1 required skill missing</p>
              <p className="mt-1 font-display text-2xl font-semibold text-slate-900">
                max {CAPS.oneMissing}
              </p>
            </div>
            <div className="rounded-xl bg-rose-50/60 p-4 ring-1 ring-inset ring-rose-100">
              <p className="text-xs font-medium text-rose-700">2 or more missing</p>
              <p className="mt-1 font-display text-2xl font-semibold text-slate-900">
                max {CAPS.twoOrMoreMissing}
              </p>
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">Missing preferred skills lower the skills part but never cap the score.</p>
        </section>

        <section className="card min-w-0 p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <Target className="size-[18px]" />
            </span>
            <h2 className="card-title">From score to verdict</h2>
          </div>

          <div className="mt-5 flex h-2.5 overflow-hidden rounded-full">
            {[...VERDICT_BANDS].reverse().map((band) => (
              <div key={band.verdict} style={{ width: `${band.width}%`, backgroundColor: VERDICT_STYLES[band.verdict].hex }} />
            ))}
          </div>
          {/* Tick labels placed at their exact positions on the bar */}
          <div className="relative mt-1.5 h-4 font-display text-[11px] text-slate-400">
            <span className="absolute left-0">0</span>
            <span className="absolute left-1/2 -translate-x-1/2">50</span>
            <span className="absolute left-3/4 -translate-x-1/2">75</span>
            <span className="absolute right-0">100</span>
          </div>

          <ul className="mt-4 divide-y divide-slate-100">
            {VERDICT_BANDS.map((band) => (
              <li key={band.verdict} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-sm">
                <span className="w-32 shrink-0">
                  <VerdictBadge verdict={band.verdict} />
                </span>
                <span className="w-16 shrink-0 font-display font-semibold text-slate-900">{band.range}</span>
                <span className="basis-full text-slate-500 sm:flex-1 sm:basis-auto">{band.text}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Worked example */}
      <section className="card p-5 sm:p-8">
        <p className="eyebrow">Worked example</p>
        <h2 className="mt-1 font-display text-lg font-semibold text-slate-900">Frontend Developer, 2–4 years, B.Tech in CS</h2>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-5">
          <div className="min-w-0 lg:col-span-3">
            <div className="overflow-x-auto rounded-xl border border-slate-100">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5 sm:px-4 font-medium">Skill</th>
                    <th className="px-3 py-2.5 sm:px-4 font-medium">Verdict</th>
                    <th className="px-3 py-2.5 sm:px-4 text-right font-medium">Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {EXAMPLE_SKILLS.map((s) => {
                    const { chip, label } = STATUS_STYLES[s.status];
                    return (
                      <tr key={s.skill}>
                        <td className="px-3 py-2.5 sm:px-4">
                          <span className="font-medium text-slate-900">{s.skill}</span>
                          <span className="block text-[11px] font-medium tracking-wide text-slate-400 uppercase sm:ml-2 sm:inline">{s.type}</span>
                        </td>
                        <td className="px-3 py-2.5 sm:px-4">
                          <span className={`rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${chip}`}>{label}</span>
                        </td>
                        <td className="px-3 py-2.5 text-right font-display whitespace-nowrap text-slate-700 sm:px-4">
                          <span className="hidden sm:inline">{SKILL_POINTS[s.status]} × {weightOf(s.type)} = </span><span className="font-semibold text-slate-900">{SKILL_POINTS[s.status] * weightOf(s.type)}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Skills part = {exampleEarned} ÷ {exampleMax} points = <strong className="text-slate-700">{EXAMPLE.skills}</strong>
            </p>
          </div>

          <div className="flex flex-col rounded-xl bg-slate-50/70 p-5 lg:col-span-2">
            <ul className="space-y-2.5 text-sm">
              <li className="flex justify-between gap-3">
                <span className="text-slate-600">Skills {EXAMPLE.skills} × 60%</span>
                <span className="font-display font-semibold text-slate-900">{(EXAMPLE.skills * 0.6).toFixed(1)}</span>
              </li>
              <li className="flex justify-between gap-3">
                <span className="text-slate-600">Experience 100 × 25% <span className="text-slate-400">(3.5 yrs)</span></span>
                <span className="font-display font-semibold text-slate-900">25.0</span>
              </li>
              <li className="flex justify-between gap-3">
                <span className="text-slate-600">Qualification 100 × 15%</span>
                <span className="font-display font-semibold text-slate-900">15.0</span>
              </li>
              <li className="flex justify-between gap-3 text-slate-500">
                <span>Cap (no required skill missing)</span>
                <span>none</span>
              </li>
            </ul>
            <div className="mt-auto flex items-center justify-between border-t border-slate-200 pt-4">
              <div>
                <p className="text-xs text-slate-500">Final score</p>
                <p className="font-display text-3xl font-semibold text-slate-900">
                  {exampleScore}
                  <span className="text-base text-slate-400"> /100</span>
                </p>
              </div>
              <VerdictBadge verdict={verdictForScore(exampleScore)} />
            </div>
          </div>
        </div>
      </section>

      {/* Notes + CTA */}
      <section className="card flex flex-col gap-6 p-5 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
        <ul className="space-y-2">
          {NOTES.map((note) => (
            <li key={note} className="flex gap-2.5 text-sm text-slate-600">
              <Info className="mt-0.5 size-4 shrink-0 text-slate-400" />
              {note}
            </li>
          ))}
        </ul>
        <Link to="/compare" className="btn btn-primary w-full shrink-0 sm:w-auto">
          Try a comparison <ArrowRight className="size-4" />
        </Link>
      </section>
    </div>
  );
}
