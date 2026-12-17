import { useId, useState } from 'react';
import { Check, Minus, Quote, X } from 'lucide-react';

export const STATUS_STYLES = {
  matched: { chip: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', icon: Check, label: 'Matched' },
  similar: { chip: 'bg-amber-50 text-amber-700 ring-amber-600/20', icon: Minus, label: 'Similar' },
  partial: { chip: 'bg-amber-50 text-amber-700 ring-amber-600/20', icon: Minus, label: 'Partial' },
  missing: { chip: 'bg-rose-50 text-rose-700 ring-rose-600/20', icon: X, label: 'Missing' },
};

/**
 * One skill as a coloured chip. If there is evidence, it shows on hover,
 * on keyboard focus, or on tap (for touch screens).
 */
export default function SkillChip({ skill }) {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();
  const { chip, icon: Icon } = STATUS_STYLES[skill.status] ?? STATUS_STYLES.missing;
  const hasEvidence = Boolean(skill.evidence);
  const showLabel = skill.status === 'similar' || skill.status === 'partial';
  const showRequired = skill.status === 'missing' && skill.type === 'required';

  return (
    <span className="relative inline-block" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        onBlur={() => setOpen(false)}
        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium ring-1 ring-inset transition hover:shadow-sm ${chip} ${
          hasEvidence ? 'cursor-help' : 'cursor-default'
        }`}
        aria-describedby={hasEvidence && open ? tooltipId : undefined}
      >
        <Icon className="size-3.5" strokeWidth={2.5} />
        {skill.skill}
        {showLabel && <span className="rounded bg-white/80 px-1.5 py-px text-[10px] font-semibold tracking-wide uppercase">{skill.status}</span>}
        {showRequired && <span className="rounded bg-white/80 px-1.5 py-px text-[10px] font-semibold tracking-wide uppercase">Required</span>}
      </button>

      {hasEvidence && open && (
        <span
          id={tooltipId}
          role="tooltip"
          className="absolute bottom-full left-0 z-20 mb-2 w-72 animate-pop-in rounded-xl bg-slate-900 p-3 text-xs leading-relaxed text-slate-100 shadow-[var(--shadow-raised)]"
        >
          <span className="mb-1.5 flex items-center gap-1.5 font-semibold text-slate-400">
            <Quote className="size-3" /> Evidence from resume
          </span>
          {skill.evidence}
        </span>
      )}
    </span>
  );
}
