import path from 'node:path';
import mammoth from 'mammoth';
import { AppError } from './errorHandler.js';

const MIN_TEXT_LENGTH = 50;

async function docxToText(buffer) {
  const { value } = await mammoth.extractRawText({ buffer });
  return value.trim();
}

/**
 * Turns one document into Gemini input parts.
 * PDFs go straight to Gemini as inlineData; DOCX and TXT become plain text.
 * `label` is 'JOB_DESCRIPTION' or 'RESUME' and marks where the document starts and ends.
 */
export async function documentToParts({ file, text, label }) {
  const open = { text: `<${label}>` };
  const close = { text: `</${label}>` };

  if (!file) return [open, { text }, close];

  const ext = path.extname(file.originalname).toLowerCase();

  if (ext === '.pdf') {
    const inlineData = { mimeType: 'application/pdf', data: file.buffer.toString('base64') };
    return [open, { inlineData }, close];
  }

  const extracted = ext === '.docx' ? await docxToText(file.buffer) : file.buffer.toString('utf8').trim();

  if (extracted.length < MIN_TEXT_LENGTH) {
    const what = label === 'RESUME' ? 'the resume' : 'the job description';
    throw new AppError(`Could not read enough text from ${what}. Is the file empty?`, 422);
  }
  return [open, { text: extracted }, close];
}
