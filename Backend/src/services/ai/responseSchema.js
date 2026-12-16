import { Type } from '@google/genai';

/**
 * The JSON shape Gemini must return. Note: there is no score here on purpose.
 * The score is computed by utils/scoreCalculator.js from these verdicts.
 */

const nullableString = { type: Type.STRING, nullable: true };
const nullableNumber = { type: Type.NUMBER, nullable: true };

const jdSchema = {
  type: Type.OBJECT,
  properties: {
    title: nullableString,
    company: nullableString,
    requiredSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
    preferredSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
    experienceMin: nullableNumber,
    experienceMax: nullableNumber,
    qualification: nullableString,
  },
  required: ['title', 'company', 'requiredSkills', 'preferredSkills', 'experienceMin', 'experienceMax', 'qualification'],
  propertyOrdering: ['title', 'company', 'requiredSkills', 'preferredSkills', 'experienceMin', 'experienceMax', 'qualification'],
};

const candidateSchema = {
  type: Type.OBJECT,
  properties: {
    name: nullableString,
    email: nullableString,
    phone: nullableString,
    currentRole: nullableString,
    totalExperienceYears: nullableNumber,
    qualification: nullableString,
  },
  required: ['name', 'email', 'phone', 'currentRole', 'totalExperienceYears', 'qualification'],
  propertyOrdering: ['name', 'email', 'phone', 'currentRole', 'totalExperienceYears', 'qualification'],
};

const skillSchema = {
  type: Type.OBJECT,
  properties: {
    skill: { type: Type.STRING },
    type: { type: Type.STRING, enum: ['required', 'preferred'] },
    status: { type: Type.STRING, enum: ['matched', 'similar', 'partial', 'missing'] },
    evidence: { type: Type.STRING },
  },
  required: ['skill', 'type', 'status', 'evidence'],
  propertyOrdering: ['skill', 'type', 'status', 'evidence'],
};

export const responseSchema = {
  type: Type.OBJECT,
  properties: {
    isJobDescription: { type: Type.BOOLEAN },
    isResume: { type: Type.BOOLEAN },
    jd: jdSchema,
    candidate: candidateSchema,
    skills: { type: Type.ARRAY, items: skillSchema },
    qualificationFit: {
      type: Type.STRING,
      enum: ['meets', 'related', 'does_not_meet', 'not_required'],
    },
    summary: { type: Type.STRING },
    suggestions: { type: Type.ARRAY, items: { type: Type.STRING }, maxItems: 3 },
  },
  required: ['isJobDescription', 'isResume', 'jd', 'candidate', 'skills', 'qualificationFit', 'summary', 'suggestions'],
  propertyOrdering: ['isJobDescription', 'isResume', 'jd', 'candidate', 'skills', 'qualificationFit', 'summary', 'suggestions'],
};
