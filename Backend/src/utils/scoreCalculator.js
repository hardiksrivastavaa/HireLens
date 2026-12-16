/**
 * HireLens score calculator.
 * A pure function: the AI gives per-skill verdicts, and the score is computed here
 * with fixed weights, so the same verdicts always give the same score.
 *
 *   Score = 0.60 × Skills + 0.25 × Experience + 0.15 × Qualification
 */

export const WEIGHTS = { skills: 0.6, experience: 0.25, qualification: 0.15 };

export const SKILL_POINTS = { matched: 1, similar: 0.75, partial: 0.5, missing: 0 };
export const SKILL_TYPE_WEIGHT = { required: 2, preferred: 1 };

export const QUALIFICATION_SCORES = {
  meets: 100,
  not_required: 100,
  related: 60,
  does_not_meet: 20,
};

export const CAP_ONE_REQUIRED_MISSING = 65;
export const CAP_TWO_OR_MORE_REQUIRED_MISSING = 45;

/** Skills sub-score (0–100). Required skills count twice as much as preferred ones. */
export function calculateSkillScore(skills = []) {
  if (skills.length === 0) return 100; // The JD lists no skills, so nothing can be missing.

  let earned = 0;
  let maximum = 0;
  for (const { type, status } of skills) {
    const weight = SKILL_TYPE_WEIGHT[type] ?? 1;
    earned += (SKILL_POINTS[status] ?? 0) * weight;
    maximum += weight;
  }
  return (earned / maximum) * 100;
}

const isNumber = (value) => typeof value === 'number' && Number.isFinite(value);

/**
 * Compares candidate experience with the JD range.
 * Returns { fit: 'under' | 'match' | 'over' | 'not_required', score }.
 */
export function calculateExperience(experienceMin, experienceMax, candidateYears) {
  const hasMin = isNumber(experienceMin);
  const hasMax = isNumber(experienceMax);

  if (!hasMin && !hasMax) return { fit: 'not_required', score: 100 };

  // Unknown candidate experience is treated as 0 years.
  const years = isNumber(candidateYears) ? candidateYears : 0;

  if (hasMin && years < experienceMin) {
    const shortBy = experienceMin - years;
    return { fit: 'under', score: shortBy <= 1 ? 70 : 30 };
  }
  if (hasMax && years > experienceMax + 2) {
    return { fit: 'over', score: 85 };
  }
  return { fit: 'match', score: 100 };
}

export function calculateQualificationScore(qualificationFit) {
  return QUALIFICATION_SCORES[qualificationFit] ?? QUALIFICATION_SCORES.not_required;
}

export function getVerdict(score) {
  if (score >= 75) return 'Strong Match';
  if (score >= 50) return 'Average Match';
  return 'Weak Match';
}

/** Caps the score when core (required) skills are missing. */
export function applyMissingSkillCap(score, skills = []) {
  const missingRequired = skills.filter(
    (s) => s.type === 'required' && s.status === 'missing',
  ).length;

  if (missingRequired >= 2) return Math.min(score, CAP_TWO_OR_MORE_REQUIRED_MISSING);
  if (missingRequired === 1) return Math.min(score, CAP_ONE_REQUIRED_MISSING);
  return score;
}

/**
 * Main entry point.
 * @param {object} input
 * @param {Array<{type: string, status: string}>} input.skills
 * @param {number|null} input.experienceMin
 * @param {number|null} input.experienceMax
 * @param {number|null} input.candidateYears
 * @param {string} input.qualificationFit
 */
export function calculateScore({
  skills = [],
  experienceMin = null,
  experienceMax = null,
  candidateYears = null,
  qualificationFit = 'not_required',
}) {
  const skillScore = calculateSkillScore(skills);
  const experience = calculateExperience(experienceMin, experienceMax, candidateYears);
  const qualificationScore = calculateQualificationScore(qualificationFit);

  const weighted =
    WEIGHTS.skills * skillScore +
    WEIGHTS.experience * experience.score +
    WEIGHTS.qualification * qualificationScore;

  const score = applyMissingSkillCap(Math.round(weighted), skills);

  return {
    score,
    verdict: getVerdict(score),
    skillScore: Math.round(skillScore),
    experienceScore: experience.score,
    qualificationScore,
    experienceFit: experience.fit,
    qualificationFit: qualificationFit in QUALIFICATION_SCORES ? qualificationFit : 'not_required',
  };
}
