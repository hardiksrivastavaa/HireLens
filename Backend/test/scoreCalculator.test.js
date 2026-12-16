import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateScore,
  calculateSkillScore,
  calculateExperience,
  getVerdict,
} from '../src/utils/scoreCalculator.js';

const skill = (type, status) => ({ skill: `${type}-${status}`, type, status });

const allMatched = [
  skill('required', 'matched'),
  skill('required', 'matched'),
  skill('preferred', 'matched'),
];

describe('calculateScore', () => {
  test('all skills matched, experience in range, qualification met gives 100', () => {
    const result = calculateScore({
      skills: allMatched,
      experienceMin: 2,
      experienceMax: 4,
      candidateYears: 3,
      qualificationFit: 'meets',
    });
    assert.equal(result.score, 100);
    assert.equal(result.verdict, 'Strong Match');
    assert.equal(result.skillScore, 100);
    assert.equal(result.experienceFit, 'match');
  });

  test('one required skill missing caps the score at 65', () => {
    const skills = [
      ...Array.from({ length: 9 }, () => skill('required', 'matched')),
      skill('required', 'missing'),
    ];
    const result = calculateScore({ skills, qualificationFit: 'meets' });
    // Uncapped: 0.6 × 90 + 25 + 15 = 94
    assert.equal(result.score, 65);
    assert.equal(result.verdict, 'Average Match');
  });

  test('two or more required skills missing caps the score at 45', () => {
    const skills = [
      ...Array.from({ length: 8 }, () => skill('required', 'matched')),
      skill('required', 'missing'),
      skill('required', 'missing'),
    ];
    const result = calculateScore({ skills, qualificationFit: 'meets' });
    assert.equal(result.score, 45);
    assert.equal(result.verdict, 'Weak Match');
  });

  test('missing preferred skills do not trigger a cap', () => {
    const skills = [skill('required', 'matched'), skill('preferred', 'missing'), skill('preferred', 'missing')];
    const result = calculateScore({ skills, qualificationFit: 'meets' });
    // Skills: 2 / 4 = 50 → 0.6 × 50 + 25 + 15 = 70
    assert.equal(result.score, 70);
  });

  test('caps never raise a low score', () => {
    const skills = [skill('required', 'missing'), skill('required', 'partial')];
    const result = calculateScore({ skills, experienceMin: 5, candidateYears: 0, qualificationFit: 'does_not_meet' });
    // Skills 25 → 15 + 0.25 × 30 + 0.15 × 20 = 25.5 → 26
    assert.equal(result.score, 26);
  });

  test('unknown qualification fit falls back to not_required', () => {
    const result = calculateScore({ skills: allMatched, qualificationFit: 'something' });
    assert.equal(result.qualificationFit, 'not_required');
    assert.equal(result.qualificationScore, 100);
  });
});

describe('calculateSkillScore', () => {
  test('uses points per status and counts required skills twice', () => {
    const skills = [skill('required', 'similar'), skill('preferred', 'partial')];
    // (0.75 × 2 + 0.5 × 1) / 3 × 100 = 66.67
    assert.equal(Math.round(calculateSkillScore(skills)), 67);
  });

  test('no skills in the JD gives 100', () => {
    assert.equal(calculateSkillScore([]), 100);
  });
});

describe('calculateExperience', () => {
  test('JD gives no experience: not_required, 100', () => {
    assert.deepEqual(calculateExperience(null, null, 1), { fit: 'not_required', score: 100 });
  });

  test('inside the range: match, 100', () => {
    assert.deepEqual(calculateExperience(2, 4, 3.5), { fit: 'match', score: 100 });
    assert.deepEqual(calculateExperience(2, 4, 2), { fit: 'match', score: 100 });
  });

  test('up to 1 year short: under, 70', () => {
    assert.deepEqual(calculateExperience(3, 5, 2), { fit: 'under', score: 70 });
    assert.deepEqual(calculateExperience(3, null, 2.5), { fit: 'under', score: 70 });
  });

  test('more than 1 year short: under, 30', () => {
    assert.deepEqual(calculateExperience(3, 5, 1.5), { fit: 'under', score: 30 });
  });

  test('unknown candidate experience counts as 0 years', () => {
    assert.deepEqual(calculateExperience(2, null, null), { fit: 'under', score: 30 });
  });

  test('up to 2 years over the max is still a match', () => {
    assert.deepEqual(calculateExperience(2, 4, 6), { fit: 'match', score: 100 });
  });

  test('more than 2 years over the max: over, 85', () => {
    assert.deepEqual(calculateExperience(2, 4, 6.5), { fit: 'over', score: 85 });
  });

  test('only a minimum ("3+ years") is never over', () => {
    assert.deepEqual(calculateExperience(3, null, 15), { fit: 'match', score: 100 });
  });
});

describe('getVerdict boundaries', () => {
  test('49 is Weak, 50 is Average', () => {
    assert.equal(getVerdict(49), 'Weak Match');
    assert.equal(getVerdict(50), 'Average Match');
  });

  test('74 is Average, 75 is Strong', () => {
    assert.equal(getVerdict(74), 'Average Match');
    assert.equal(getVerdict(75), 'Strong Match');
  });

  test('0 and 100', () => {
    assert.equal(getVerdict(0), 'Weak Match');
    assert.equal(getVerdict(100), 'Strong Match');
  });
});
