import { useState } from 'react';
import { Check, Minus, X } from 'lucide-react';

const STATUS_STYLES = {
  matched: { chip: 'bg-green-50 text-green-800 ring-green-600/20', icon: Check },
  similar: { chip: 'bg-amber-50 text-amber-800 ring-amber-600/20', icon: Minus },
  partial: { chip: 'bg-amber-50 text-amber-800 ring-amber-600/20', icon: Minus },
  missing: { chip: 'bg-red-50 text-red-800 ring-red-600/20', icon: X },
};

/**
 * One skill as a coloured chip. If there is evidence, it shows on hover,
 * on keyboard focus, or on tap (for touch screens).
 */
export default function SkillChip({ skill }) {
  const [open, setOpen] = useState(false);
  const { chip, icon: Icon } = STATUS_STYLES[skill.status] ?? STATUS_STYLES.missing;
  const hasEvidence = Boolean(skill.evidence);
  const showLabel = skill.status === 'similar' || skill.status === 'partial';
  const showRequired = skill.status === 'missing' && skill.type === 'required';

  return (
    <span
      className="relative inline-block"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        onBlur={() => setOpen(false)}
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${chip} ${
          hasEvidence ? 'cursor-help' : 'cursor-default'
        }`}
        aria-describedby={hasEvidence && open ? `evidence-${skill.skill}` : undefined}
      >
        <Icon className="size-3.5" />
        {skill.skill}
        {showLabel && <span className="rounded bg-white/70 px-1 text-[10px] uppercase tracking-wide">{skill.status}</span>}
        {showRequired && <span className="rounded bg-white/70 px-1 text-[10px] uppercase tracking-wide">Required</span>}
      </button>

      {hasEvidence && open && (
        <span
          id={`evidence-${skill.skill}`}
          role="tooltip"
          className="absolute bottom-full left-0 z-10 mb-2 w-64 rounded-lg bg-gray-900 p-2.5 text-xs leading-relaxed text-white shadow-lg"
        >
          <span className="mb-1 block font-semibold text-gray-300">Evidence from resume</span>
          “{skill.evidence}”
        </span>
      )}
    </span>
  );
}
