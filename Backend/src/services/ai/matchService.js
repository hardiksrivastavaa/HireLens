import { GoogleGenAI } from '@google/genai';
import { SYSTEM_INSTRUCTION, USER_INSTRUCTION } from './matchPrompt.js';
import { responseSchema } from './responseSchema.js';
import { documentToParts } from '../../utils/fileText.js';
import { AppError } from '../../utils/errorHandler.js';

export const AI_MODEL = 'gemini-2.5-flash';
const TIMEOUT_MS = 45_000;
const MAX_RETRIES = 2;
const RETRYABLE_STATUS = new Set([429, 503]);

let client = null;
function getClient() {
  if (!process.env.GEMINI_API_KEY) throw new AppError('GEMINI_API_KEY is not set on the server', 500);
  client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return client;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function isRetryable(error) {
  return error.name === 'AbortError' || error.isTimeout || RETRYABLE_STATUS.has(error.status);
}

/** One Gemini call that is aborted after 45 seconds. */
async function callGeminiOnce(contents) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await getClient().models.generateContent({
      model: AI_MODEL,
      contents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0,
        responseMimeType: 'application/json',
        responseSchema,
        // No "thinking" tokens: keeps each comparison fast (goal: under 30 seconds).
        thinkingConfig: { thinkingBudget: 0 },
        abortSignal: controller.signal,
      },
    });
    return JSON.parse(response.text);
  } catch (error) {
    if (controller.signal.aborted) error.isTimeout = true;
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

/** Calls Gemini with up to 2 retries on timeout, 429 or 503. */
async function callGeminiWithRetry(contents) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await callGeminiOnce(contents);
    } catch (error) {
      if (attempt >= MAX_RETRIES || !isRetryable(error)) throw toFriendlyError(error);
      await sleep(1000 * 2 ** attempt); // 1s, then 2s
    }
  }
}

function toFriendlyError(error) {
  if (error instanceof AppError) return error;
  if (error.isTimeout) return new AppError('The AI took too long to respond. Please try again.', 504);
  if (error.status === 429) return new AppError('The AI service is busy right now. Please try again in a minute.', 503);
  if (error instanceof SyntaxError) return new AppError('The AI returned an unreadable answer. Please try again.', 502);
  console.error('Gemini error:', error);
  return new AppError('The AI service failed. Please try again.', 502);
}

const cleanString = (value) => (typeof value === 'string' && value.trim() ? value.trim() : null);
const cleanNumber = (value) => (typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null);
const cleanList = (list) => [...new Set((list ?? []).map((s) => s?.trim()).filter(Boolean))];

/** Tidies the AI answer so the rest of the app can trust its shape. */
function normalizeAnalysis(raw) {
  const skills = (raw.skills ?? [])
    .filter((s) => cleanString(s?.skill))
    .map((s) => ({
      skill: s.skill.trim(),
      type: s.type === 'preferred' ? 'preferred' : 'required',
      status: ['matched', 'similar', 'partial', 'missing'].includes(s.status) ? s.status : 'missing',
      evidence: s.status === 'missing' ? '' : (s.evidence ?? '').trim(),
    }));

  return {
    jd: {
      title: cleanString(raw.jd?.title),
      company: cleanString(raw.jd?.company),
      requiredSkills: cleanList(raw.jd?.requiredSkills),
      preferredSkills: cleanList(raw.jd?.preferredSkills),
      experienceMin: cleanNumber(raw.jd?.experienceMin),
      experienceMax: cleanNumber(raw.jd?.experienceMax),
      qualification: cleanString(raw.jd?.qualification),
    },
    candidate: {
      name: cleanString(raw.candidate?.name),
      email: cleanString(raw.candidate?.email),
      phone: cleanString(raw.candidate?.phone),
      currentRole: cleanString(raw.candidate?.currentRole),
      qualification: cleanString(raw.candidate?.qualification),
      totalExperienceYears: cleanNumber(raw.candidate?.totalExperienceYears),
    },
    skills,
    qualificationFit: raw.qualificationFit ?? 'not_required',
    summary: (raw.summary ?? '').trim(),
    suggestions: cleanList(raw.suggestions).slice(0, 3),
  };
}

/**
 * Analyses one JD and one resume in a single Gemini call.
 * @param {{ jdFile?: object, jdText?: string, resumeFile: object }} input
 * @returns normalized analysis (no score)
 */
export async function analyzeMatch({ jdFile, jdText, resumeFile }) {
  const jdParts = await documentToParts({ file: jdFile, text: jdText, label: 'JOB_DESCRIPTION' });
  const resumeParts = await documentToParts({ file: resumeFile, label: 'RESUME' });
  const today = new Date().toISOString().slice(0, 10);

  const contents = [
    {
      role: 'user',
      parts: [{ text: `${USER_INSTRUCTION} Today's date is ${today}.` }, ...jdParts, ...resumeParts],
    },
  ];

  const raw = await callGeminiWithRetry(contents);

  if (!raw.isJobDescription) throw new AppError("This doesn't look like a job description", 422);
  if (!raw.isResume) throw new AppError("This doesn't look like a resume", 422);

  return normalizeAnalysis(raw);
}
