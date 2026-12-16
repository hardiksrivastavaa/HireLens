import { GoogleGenAI } from '@google/genai';
import { SYSTEM_INSTRUCTION, USER_INSTRUCTION } from './matchPrompt.js';
import { responseSchema } from './responseSchema.js';
import { documentToParts } from '../../utils/fileText.js';
import { AppError } from '../../utils/errorHandler.js';

// The PRD named gemini-2.5-flash, but Google closed it to new API keys.
// Both models below were tested with this prompt and schema; .env can override them.
export const AI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash';
// Faster but less accurate; used only for retries when the main model is busy or slow.
export const FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL || 'gemini-3.5-flash-lite';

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

// Flash models accept "no thinking" (fast, goal: under 30 s); Flash-Lite rejects that setting.
const thinkingConfigFor = (model) => (model.includes('lite') ? undefined : { thinkingBudget: 0 });

/** One Gemini call that is aborted after 45 seconds. */
async function callGeminiOnce(model, contents) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const thinkingConfig = thinkingConfigFor(model);

  try {
    const response = await getClient().models.generateContent({
      model,
      contents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0,
        responseMimeType: 'application/json',
        responseSchema,
        ...(thinkingConfig ? { thinkingConfig } : {}),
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

/**
 * Calls Gemini with up to 2 retries on timeout, 429 or 503.
 * The first try uses the main model; retries use the fallback model.
 * Returns { raw, model } so the saved comparison records which model answered.
 */
async function callGeminiWithRetry(contents) {
  for (let attempt = 0; ; attempt++) {
    const model = attempt === 0 ? AI_MODEL : FALLBACK_MODEL;
    try {
      return { raw: await callGeminiOnce(model, contents), model };
    } catch (error) {
      if (attempt >= MAX_RETRIES || !isRetryable(error)) throw toFriendlyError(error, model);
      console.warn(`Gemini ${model} attempt ${attempt + 1} failed (${error.isTimeout ? 'timeout' : error.status}); retrying with ${FALLBACK_MODEL}`);
      await sleep(1000 * 2 ** attempt); // 1s, then 2s
    }
  }
}

function toFriendlyError(error, model) {
  if (error instanceof AppError) return error;
  if (error.isTimeout) return new AppError('The AI took too long to respond. Please try again.', 504);
  if (RETRYABLE_STATUS.has(error.status)) {
    return new AppError('The AI service is busy right now. Please try again in a minute.', 503);
  }
  if (error instanceof SyntaxError) return new AppError('The AI returned an unreadable answer. Please try again.', 502);
  console.error('Gemini error:', error);
  if (error.status === 404) {
    return new AppError(`The AI model "${model}" is not available. Set GEMINI_MODEL in the backend .env.`, 502);
  }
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

  const { raw, model } = await callGeminiWithRetry(contents);

  if (!raw.isJobDescription) throw new AppError("This doesn't look like a job description", 422);
  if (!raw.isResume) throw new AppError("This doesn't look like a resume", 422);

  return { ...normalizeAnalysis(raw), model };
}
