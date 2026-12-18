import path from 'node:path';
import { z } from 'zod';

export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
export const JD_TEXT_MIN = 200;
export const JD_TEXT_MAX = 20000;

const MIME = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  txt: 'text/plain',
};

// Each allowed extension with the MIME types browsers send for it.
export const ALLOWED_TYPES = {
  jdFile: { '.pdf': [MIME.pdf], '.docx': [MIME.docx], '.txt': [MIME.txt] },
  resumeFile: { '.pdf': [MIME.pdf], '.docx': [MIME.docx] },
};

export const listQuerySchema = z.object({
  search: z.string().trim().max(100).optional().default(''),
  verdict: z.enum(['all', 'strong', 'average', 'weak']).optional().default('all'),
  minScore: z.coerce.number().min(0).max(100).optional().default(0),
  maxScore: z.coerce.number().min(0).max(100).optional().default(100),
  sort: z.enum(['newest', 'score_desc', 'score_asc']).optional().default('newest'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
});

/** Returns the first zod issue as a readable string. */
export function firstZodMessage(error) {
  return error.issues[0]?.message ?? 'Invalid input';
}

/** Checks one uploaded file by extension AND MIME type. Returns an error message or null. */
export function checkFileType(file, fieldName) {
  const allowed = ALLOWED_TYPES[fieldName];
  const ext = path.extname(file.originalname || '').toLowerCase();
  const mimes = allowed[ext];

  if (!mimes || !mimes.includes(file.mimetype)) {
    const list = Object.keys(allowed).map((e) => e.slice(1).toUpperCase()).join(', ');
    const label = fieldName === 'jdFile' ? 'Job description' : 'Resume';
    return `${label} must be a ${list} file`;
  }
  if (file.size > MAX_FILE_SIZE) return 'Each file must be 5 MB or smaller';
  return null;
}

const optionalId = (value) => (typeof value === 'string' && value.trim() ? value.trim() : null);

/**
 * Validates the inputs of a new comparison.
 * `files` is multer's req.files ({ jdFile?: [file], resumeFile?: [file] }).
 * Instead of a new JD or resume, the body can name an earlier comparison whose
 * JD (jdFromId) or resume (resumeFromId) should be used again.
 * Returns { error } or { jdFile, jdText, resumeFile, jdSource, jdFromId, resumeFromId }.
 * When both a JD file and JD text are sent, the file wins (as the UI says).
 */
export function validateComparisonInput(files = {}, body = {}) {
  const jdFile = files.jdFile?.[0] ?? null;
  const resumeFile = files.resumeFile?.[0] ?? null;
  const jdText = typeof body.jdText === 'string' ? body.jdText.trim() : '';
  const jdFromId = jdFile || jdText ? null : optionalId(body.jdFromId);
  const resumeFromId = resumeFile ? null : optionalId(body.resumeFromId);

  if (jdFromId && resumeFromId) return { error: 'Add a new job description or a new resume to compare' };
  if (!resumeFile && !resumeFromId) return { error: 'Please upload a resume (PDF or DOCX)' };
  if (!jdFile && !jdText && !jdFromId) return { error: 'Please upload a job description or paste its text' };

  if (jdFromId) {
    const resumeError = checkFileType(resumeFile, 'resumeFile');
    return resumeError ? { error: resumeError } : { jdFromId, resumeFile, resumeFromId: null };
  }

  if (jdFile) {
    const jdError = checkFileType(jdFile, 'jdFile');
    if (jdError) return { error: jdError };
  } else if (jdText.length < JD_TEXT_MIN || jdText.length > JD_TEXT_MAX) {
    return {
      error: `Job description text must be ${JD_TEXT_MIN} to ${JD_TEXT_MAX.toLocaleString('en-US')} characters`,
    };
  }

  if (resumeFile) {
    const resumeError = checkFileType(resumeFile, 'resumeFile');
    if (resumeError) return { error: resumeError };
  }

  return {
    jdFile,
    resumeFile,
    resumeFromId,
    jdFromId: null,
    jdText: jdFile ? null : jdText,
    jdSource: jdFile ? 'file' : 'text',
  };
}
