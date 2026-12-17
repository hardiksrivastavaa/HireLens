import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  FileSearch,
  FileText,
  Filter,
  Gauge,
  History,
  LayoutDashboard,
  Lock,
  Menu,
  Minus,
  Quote,
  Scale,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import Logo from '../components/Logo.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

const NAV = [
  { id: 'features', label: 'Features' },
  { id: 'how-it-works', label: 'How it works' },
  { id: 'scoring', label: 'Scoring' },
  { id: 'privacy', label: 'Privacy' },
];

const FEATURES = [
  { icon: Gauge, title: 'A clear 0–100 score', text: 'Every resume gets one match score and a verdict: Strong, Average or Weak.', tone: 'bg-brand-50 text-brand-600' },
  { icon: Quote, title: 'Evidence for every skill', text: 'Each JD skill shows the exact resume line that proves it, or says it is missing.', tone: 'bg-violet-50 text-violet-600' },
  { icon: Scale, title: 'Fixed, fair weights', text: 'The AI judges skills; HireLens calculates the score. Same resume, same score.', tone: 'bg-emerald-50 text-emerald-600' },
  { icon: FileText, title: 'PDF, DOCX or pasted text', text: 'Upload the JD and resume as files, or paste the job description directly.', tone: 'bg-amber-50 text-amber-600' },
  { icon: History, title: 'History with filters', text: 'Every comparison is saved. Search, sort and filter by verdict or score.', tone: 'bg-sky-50 text-sky-600' },
  { icon: LayoutDashboard, title: 'Dashboard and reports', text: 'See your screening at a glance and download a PDF report for any candidate.', tone: 'bg-rose-50 text-rose-600' },
];

const STEPS = [
  { icon: Upload, title: 'Add the job description', text: 'Upload a PDF, DOCX or TXT file, or paste the text.' },
  { icon: FileText, title: 'Add the resume', text: 'Upload the candidate’s resume as a PDF or DOCX.' },
  { icon: Sparkles, title: 'Get the match', text: 'In about 30 seconds: a score, a verdict, skill-by-skill evidence and suggestions.' },
];

const PREVIEW_SKILLS = [
  { skill: 'React', status: 'matched' },
  { skill: 'Node.js', status: 'matched' },
  { skill: 'TypeScript', status: 'matched' },
  { skill: 'PostgreSQL', status: 'similar' },
  { skill: 'AWS', status: 'partial' },
  { skill: 'Kubernetes', status: 'missing' },
];

const CHIP = {
  matched: { cls: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', icon: Check },
  similar: { cls: 'bg-amber-50 text-amber-700 ring-amber-600/20', icon: Minus },
  partial: { cls: 'bg-amber-50 text-amber-700 ring-amber-600/20', icon: Minus },
  missing: { cls: 'bg-rose-50 text-rose-700 ring-rose-600/20', icon: X },
};

/** Smoothly scrolls to a section on this page. */
function scrollToSection(event, id) {
  event.preventDefault();
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function SectionHeading({ eyebrow, title, text }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="eyebrow text-brand-600">{eyebrow}</p>
      <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">{title}</h2>
      {text && <p className="mt-4 text-base leading-relaxed text-slate-500">{text}</p>}
    </div>
  );
}

/** A static picture of a result page, built with the app's own styles. */
function ProductPreview() {
  const score = 82;
  const r = 42;
  const c = 2 * Math.PI * r;
  const bars = [
    { label: 'Skills', weight: '60%', value: 78, color: 'bg-emerald-500' },
    { label: 'Experience', weight: '25%', value: 100, color: 'bg-emerald-500' },
    { label: 'Qualification', weight: '15%', value: 60, color: 'bg-amber-500' },
  ];

  return (
    <div className="relative">
      {/* Glow behind the card */}
      <div className="absolute -inset-6 rounded-[2rem] bg-gradient-to-tr from-brand-200/60 via-violet-200/40 to-emerald-200/40 blur-2xl" aria-hidden="true" />

      <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_30px_60px_-20px_rgb(15_23_42/0.25)]">
        {/* Fake window bar */}
        <div className="flex items-center gap-1.5 border-b border-slate-100 bg-slate-50/80 px-4 py-2.5">
          <span className="size-2.5 rounded-full bg-rose-300" />
          <span className="size-2.5 rounded-full bg-amber-300" />
          <span className="size-2.5 rounded-full bg-emerald-300" />
          <span className="ml-3 truncate rounded-md bg-white px-2 py-0.5 text-[11px] text-slate-400 ring-1 ring-slate-200">hirelens · result</span>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-violet-100 font-display text-sm font-semibold text-violet-700">AR</span>
            <div className="min-w-0">
              <p className="font-display font-semibold text-slate-900">Ananya Rao</p>
              <p className="truncate text-xs text-slate-500">Full Stack Developer · Nimbus Tech</p>
            </div>
            <span className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
              <span className="size-1.5 rounded-full bg-emerald-500" /> Strong Match
            </span>
          </div>

          <div className="mt-5 grid items-center gap-5 sm:grid-cols-[auto_1fr]">
            <div className="relative mx-auto size-28">
              <svg viewBox="0 0 100 100" className="size-28 -rotate-90">
                <circle cx="50" cy="50" r={r} fill="none" stroke="#f1f5f9" strokeWidth="9" />
                <circle cx="50" cy="50" r={r} fill="none" stroke="#10b981" strokeWidth="9" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-3xl font-semibold text-slate-900">{score}</span>
                <span className="text-[10px] text-slate-400">out of 100</span>
              </div>
            </div>
            <div className="space-y-3">
              {bars.map((b) => (
                <div key={b.label}>
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-700">
                      {b.label} <span className="font-normal text-slate-400">{b.weight}</span>
                    </span>
                    <span className="font-display font-semibold text-slate-900">{b.value}</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-slate-100">
                    <div className={`h-full rounded-full ${b.color}`} style={{ width: `${b.value}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-1.5">
            {PREVIEW_SKILLS.map(({ skill, status }) => {
              const { cls, icon: Icon } = CHIP[status];
              return (
                <span key={skill} className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${cls}`}>
                  <Icon className="size-3" strokeWidth={2.5} /> {skill}
                </span>
              );
            })}
          </div>

          <div className="mt-4 flex gap-2.5 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
            <Quote className="mt-0.5 size-3.5 shrink-0 text-slate-400" />
            <p>
              “Built REST APIs in Node.js serving 50k daily users” <span className="text-slate-400">— evidence for</span>{' '}
              <span className="font-medium text-slate-900">Node.js</span>
            </p>
          </div>
        </div>
      </div>

      {/* Floating detail cards (large screens only) */}
      <div className="absolute -bottom-5 -left-10 hidden items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-lg ring-1 ring-slate-200 xl:flex">
        <span className="flex size-6 items-center justify-center rounded-md bg-brand-50 text-brand-600"><FileSearch className="size-3.5" /></span>
        12 JD skills checked
      </div>
      <div className="absolute -top-5 -right-6 hidden items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-lg ring-1 ring-slate-200 xl:flex">
        <span className="flex size-6 items-center justify-center rounded-md bg-emerald-50 text-emerald-600"><Gauge className="size-3.5" /></span>
        Scored in 24 s
      </div>
    </div>
  );
}

export default function Home() {
  useDocumentTitle('AI resume screening');
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Give the nav bar a border and shadow once the page is scrolled.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const primaryCta = user
    ? { to: '/dashboard', label: 'Open dashboard' }
    : { to: '/register', label: 'Get started free' };

  return (
    <div className="min-h-screen bg-white">
      {/* ---------- Nav ---------- */}
      <header
        className={`sticky top-0 z-40 border-b transition-colors ${
          scrolled || menuOpen ? 'border-slate-200/80 bg-white/90 backdrop-blur-md' : 'border-transparent bg-white/0'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <Link to="/" aria-label="HireLens home">
            <Logo />
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Sections">
            {NAV.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => scrollToSection(e, item.id)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            {!user && (
              <Link to="/login" className="btn btn-ghost">
                Log in
              </Link>
            )}
            <Link to={primaryCta.to} className="btn btn-primary">
              {primaryCta.label} <ArrowRight className="size-4" />
            </Link>
          </div>

          <button className="btn-icon md:hidden" onClick={() => setMenuOpen((o) => !o)} aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen}>
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="animate-fade-in border-t border-slate-100 px-5 pt-2 pb-5 md:hidden">
            {NAV.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  setMenuOpen(false);
                  scrollToSection(e, item.id);
                }}
                className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                {item.label}
              </a>
            ))}
            <div className="mt-3 grid gap-2">
              {!user && (
                <Link to="/login" className="btn btn-secondary">
                  Log in
                </Link>
              )}
              <Link to={primaryCta.to} className="btn btn-primary">
                {primaryCta.label}
              </Link>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* ---------- Hero ---------- */}
        <section className="relative -mt-16 overflow-hidden pt-16">
          <div className="absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)] opacity-60" aria-hidden="true" />
          <div className="absolute -top-40 left-1/2 h-[480px] w-[900px] -translate-x-1/2 rounded-full bg-brand-100/50 blur-3xl" aria-hidden="true" />

          <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-14 px-5 pt-14 pb-20 sm:px-8 lg:grid-cols-2 lg:pt-20 lg:pb-28">
            <div className="text-center lg:text-left">
              <p className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-600 shadow-sm ring-1 ring-slate-200">
                <span className="size-1.5 rounded-full bg-emerald-500" /> AI resume screening for recruiters
              </p>
              <h1 className="mt-6 text-4xl leading-[1.1] font-semibold tracking-tight text-slate-900 sm:text-5xl lg:text-[56px]">
                Find the right candidate, <span className="bg-gradient-to-r from-brand-600 to-violet-600 bg-clip-text text-transparent">with the receipts.</span>
              </h1>
              <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-slate-500 lg:mx-0">
                Upload a job description and a resume. HireLens checks every required skill, shows the evidence from the resume and gives a score you can explain.
              </p>

              <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
                <Link to={primaryCta.to} className="btn btn-primary h-12 w-full px-6 text-base sm:w-auto">
                  {primaryCta.label} <ArrowRight className="size-4" />
                </Link>
                <a href="#how-it-works" onClick={(e) => scrollToSection(e, 'how-it-works')} className="btn btn-secondary h-12 w-full px-6 text-base sm:w-auto">
                  See how it works
                </a>
              </div>

              <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-slate-500 lg:justify-start">
                {['Score in about 30 seconds', 'Evidence for every skill', 'Files stay private'].map((t) => (
                  <li key={t} className="flex items-center gap-1.5">
                    <Check className="size-4 text-emerald-500" strokeWidth={2.5} /> {t}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mx-auto w-full max-w-lg lg:max-w-none">
              <ProductPreview />
            </div>
          </div>
        </section>

        {/* ---------- Features ---------- */}
        <section id="features" className="scroll-mt-16 border-t border-slate-100 bg-slate-50/60 py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <SectionHeading
              eyebrow="Features"
              title="Everything you need to screen faster"
              text="Stop reading every resume line by line. HireLens does the first pass and shows its working."
            />
            <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, text, tone }) => (
                <div key={title} className="card group p-6 transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-raised)]">
                  <span className={`flex size-11 items-center justify-center rounded-xl ${tone}`}>
                    <Icon className="size-5" />
                  </span>
                  <h3 className="mt-5 text-base font-semibold text-slate-900">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-500">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- How it works ---------- */}
        <section id="how-it-works" className="scroll-mt-16 py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <SectionHeading eyebrow="How it works" title="Three steps, about thirty seconds" />
            <ol className="relative mt-14 grid gap-8 md:grid-cols-3">
              {/* Connecting line behind the step numbers */}
              <div className="absolute top-6 right-[16%] left-[16%] hidden h-px bg-gradient-to-r from-brand-200 via-violet-200 to-emerald-200 md:block" aria-hidden="true" />
              {STEPS.map(({ icon: Icon, title, text }, index) => (
                <li key={title} className="relative text-center">
                  <span className="relative mx-auto flex size-12 items-center justify-center rounded-2xl bg-white text-brand-600 shadow-[var(--shadow-card)] ring-1 ring-slate-200">
                    <Icon className="size-5" />
                    <span className="absolute -top-2 -right-2 flex size-5 items-center justify-center rounded-full bg-brand-600 font-display text-[11px] font-semibold text-white">
                      {index + 1}
                    </span>
                  </span>
                  <h3 className="mt-5 text-base font-semibold text-slate-900">{title}</h3>
                  <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-slate-500">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------- Scoring ---------- */}
        <section id="scoring" className="scroll-mt-16 bg-brand-950 py-20 text-white sm:py-24">
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-5 sm:px-8 lg:grid-cols-2">
            <div>
              <p className="eyebrow text-brand-300">Scoring</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">The AI judges. HireLens does the maths.</h2>
              <p className="mt-4 text-base leading-relaxed text-brand-100/80">
                The AI decides whether each skill is matched, similar, partial or missing, and quotes the resume. The score itself comes from a fixed formula, so it is
                consistent and you can always see why.
              </p>
              <ul className="mt-6 space-y-3 text-sm text-brand-100/90">
                {[
                  'Required skills count twice as much as preferred ones',
                  'Missing required skills cap the score at 65 (one) or 45 (two or more)',
                  '75+ is a Strong Match, 50–74 Average, below 50 Weak',
                ].map((t) => (
                  <li key={t} className="flex gap-2.5">
                    <Check className="mt-0.5 size-4 shrink-0 text-emerald-400" strokeWidth={2.5} /> {t}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-6 sm:p-8">
              <p className="text-sm text-brand-200">Match score</p>
              <p className="mt-2 font-display text-2xl font-semibold sm:text-3xl">
                <span className="text-brand-300">60%</span> Skills + <span className="text-violet-300">25%</span> Experience + <span className="text-emerald-300">15%</span> Qualification
              </p>
              <div className="mt-6 flex h-3 overflow-hidden rounded-full">
                <div className="w-[60%] bg-brand-500" />
                <div className="w-[25%] bg-violet-400" />
                <div className="w-[15%] bg-emerald-400" />
              </div>
              <div className="mt-6 grid grid-cols-3 gap-3 text-center">
                {[
                  ['Strong', '75–100', 'text-emerald-300'],
                  ['Average', '50–74', 'text-amber-300'],
                  ['Weak', '0–49', 'text-rose-300'],
                ].map(([label, range, color]) => (
                  <div key={label} className="rounded-xl bg-white/[0.06] p-3">
                    <p className={`text-xs font-medium ${color}`}>{label}</p>
                    <p className="mt-1 font-display text-lg font-semibold">{range}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ---------- Privacy ---------- */}
        <section id="privacy" className="scroll-mt-16 py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <SectionHeading eyebrow="Privacy and safety" title="Built to be trusted with resumes" />
            <div className="mt-14 grid gap-5 md:grid-cols-3">
              {[
                { icon: Lock, title: 'Private to your account', text: 'Comparisons and uploaded files are only visible to you. Delete one and its files go too.' },
                { icon: ShieldCheck, title: 'Safe from hidden instructions', text: 'Text inside a document is treated as data, so a resume cannot tell the AI what score to give.' },
                { icon: Filter, title: 'Checked uploads', text: 'Only PDF, DOCX and TXT files up to 5 MB are accepted, checked by type and extension.' },
              ].map(({ icon: Icon, title, text }) => (
                <div key={title} className="flex gap-4 rounded-2xl border border-slate-200/80 p-6">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                    <Icon className="size-5" />
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">{title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- Final CTA ---------- */}
        <section className="px-5 pb-20 sm:px-8 sm:pb-24">
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 to-brand-800 px-6 py-14 text-center sm:px-12 sm:py-16">
            <div className="absolute inset-0 opacity-[0.15] [background-image:radial-gradient(rgb(255_255_255/0.7)_1px,transparent_1px)] [background-size:22px_22px]" aria-hidden="true" />
            <div className="relative">
              <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Screen your next candidate in seconds</h2>
              <p className="mx-auto mt-4 max-w-xl text-base text-brand-100">
                {user ? 'Pick up where you left off.' : 'Create a free account and run your first comparison in under a minute.'}
              </p>
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <Link to={user ? '/compare' : '/register'} className="btn h-12 bg-white px-6 text-base text-brand-700 shadow-lg hover:bg-brand-50">
                  {user ? 'New comparison' : 'Create free account'} <ArrowRight className="size-4" />
                </Link>
                {!user && (
                  <Link to="/login" className="btn h-12 px-6 text-base text-white ring-1 ring-white/30 ring-inset hover:bg-white/10">
                    I already have an account
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ---------- Footer ---------- */}
      <footer className="border-t border-slate-100">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 text-sm text-slate-500 sm:flex-row sm:px-8">
          <Logo />
          <p>© {new Date().getFullYear()} HireLens · AI resume screening</p>
          <div className="flex gap-5">
            {user ? (
              <Link to="/dashboard" className="hover:text-slate-900">Dashboard</Link>
            ) : (
              <>
                <Link to="/login" className="hover:text-slate-900">Log in</Link>
                <Link to="/register" className="hover:text-slate-900">Sign up</Link>
              </>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
