import { useEffect, useState } from 'react';
import { scoreColor } from '../utils/format.js';

/** Circular score from 0 to 100, coloured by verdict, that fills in on load. */
export default function ScoreRing({ score, size = 176, stroke = 14 }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(score));
    return () => cancelAnimationFrame(frame);
  }, [score]);

  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.min(Math.max(shown, 0), 100) / 100);
  const color = scoreColor(score);

  return (
    <div className="relative" style={{ width: size, height: size }} role="img" aria-label={`Match score ${score} out of 100`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#eef2f7" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 1s cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-5xl font-semibold tracking-tight text-slate-900">{score}</span>
        <span className="mt-0.5 text-xs font-medium text-slate-400">out of 100</span>
      </div>
    </div>
  );
}
