import { Check, FileSearch, Gauge, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import Logo from './Logo.jsx';

const FEATURES = [
  { icon: Gauge, title: 'Score in under 30 seconds', text: 'One JD, one resume, one clear 0–100 match score.' },
  { icon: FileSearch, title: 'Evidence for every skill', text: 'See the exact resume line behind each match.' },
  { icon: ShieldCheck, title: 'Consistent and explainable', text: 'Fixed weights, so the same resume always scores the same.' },
];

const SAMPLE_SKILLS = [
  ['React', 'matched'],
  ['Node.js', 'matched'],
  ['PostgreSQL', 'similar'],
  ['AWS', 'partial'],
  ['Kubernetes', 'missing'],
];

const CHIP = {
  matched: 'bg-emerald-400/15 text-emerald-200 ring-emerald-300/30',
  similar: 'bg-amber-400/15 text-amber-200 ring-amber-300/30',
  partial: 'bg-amber-400/15 text-amber-200 ring-amber-300/30',
  missing: 'bg-rose-400/15 text-rose-200 ring-rose-300/30',
};

/** A static preview of a result card, shown on the brand panel. */
function SamplePreview() {
  const score = 82;
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 shadow-2xl backdrop-blur-sm">
      <div className="flex items-center gap-4">
        <div className="relative size-20 shrink-0">
          <svg viewBox="0 0 80 80" className="size-20 -rotate-90">
            <circle cx="40" cy="40" r={r} fill="none" stroke="rgb(255 255 255 / 0.12)" strokeWidth="7" />
            <circle cx="40" cy="40" r={r} fill="none" stroke="#34d399" strokeWidth="7" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center font-display text-xl font-semibold text-white">{score}</span>
        </div>
        <div className="min-w-0">
          <p className="font-display text-base font-semibold text-white">Ananya Rao</p>
          <p className="truncate text-sm text-brand-200">Full Stack Developer · Nimbus Tech</p>
          <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2 py-0.5 text-xs font-medium text-emerald-200 ring-1 ring-inset ring-emerald-300/30">
            <Check className="size-3" /> Strong Match
          </span>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {SAMPLE_SKILLS.map(([skill, status]) => (
          <span key={skill} className={`rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${CHIP[status]}`}>{skill}</span>
        ))}
      </div>
      <p className="mt-4 border-t border-white/10 pt-3 text-xs leading-relaxed text-brand-100/80">
        “Built REST APIs in Node.js serving 50k daily users” — evidence for <span className="font-medium text-white">Node.js</span>
      </p>
    </div>
  );
}

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-screen bg-white">
      {/* Form side */}
      <div className="flex w-full flex-col px-6 py-8 sm:px-10 lg:w-[46%] xl:px-16">
        <Link to="/" aria-label="HireLens home" className="self-start">
          <Logo />
        </Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <h1 className="text-[28px] font-semibold text-slate-900">{title}</h1>
          <p className="mt-2 text-sm text-slate-500">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-8 text-center text-sm text-slate-600">{footer}</p>
        </div>
        <p className="text-xs text-slate-400">© {new Date().getFullYear()} HireLens · AI resume screening</p>
      </div>

      {/* Brand side */}
      <div className="relative hidden flex-1 overflow-hidden bg-brand-950 lg:flex">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgb(53_103_246/0.55),transparent_60%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,rgb(26_56_208/0.45),transparent_55%)]" />
        <div className="absolute inset-0 opacity-[0.15] [background-image:radial-gradient(rgb(255_255_255/0.6)_1px,transparent_1px)] [background-size:22px_22px]" />

        <div className="relative z-10 m-auto w-full max-w-lg px-12 py-16">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-brand-100 ring-1 ring-inset ring-white/15">
            <span className="size-1.5 rounded-full bg-emerald-400" /> AI resume screening for recruiters
          </p>
          <h2 className="mt-5 text-4xl leading-tight font-semibold text-white">
            Find the right candidate, <span className="text-brand-300">with the receipts.</span>
          </h2>
          <p className="mt-4 text-base leading-relaxed text-brand-100/80">
            HireLens reads the job description and the resume, checks every required skill and explains the score.
          </p>

          <div className="mt-8">
            <SamplePreview />
          </div>

          <ul className="mt-8 space-y-4">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-brand-200 ring-1 ring-inset ring-white/10">
                  <Icon className="size-[18px]" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">{title}</p>
                  <p className="text-sm text-brand-100/70">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
