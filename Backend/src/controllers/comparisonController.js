import mongoose from 'mongoose';
import Comparison from '../models/Comparison.js';
import { AppError, asyncHandler } from '../utils/errorHandler.js';
import { validateComparisonInput, listQuerySchema, firstZodMessage } from '../utils/validators.js';
import { calculateScore } from '../utils/scoreCalculator.js';
import { analyzeMatch } from '../services/ai/matchService.js';
import { uploadBuffer, deleteFile, downloadFile } from '../config/cloudinary.js';

const VERDICT_FILTER = {
  strong: 'Strong Match',
  average: 'Average Match',
  weak: 'Weak Match',
};

const SORTS = {
  newest: { createdAt: -1 },
  score_desc: { 'result.score': -1, createdAt: -1 },
  score_asc: { 'result.score': 1, createdAt: -1 },
};

// Fields shown in the History table and recent lists.
const LIST_FIELDS = 'candidate.name jd.title jd.company result.score result.verdict createdAt';

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Finds one comparison owned by the user, or throws 404 (also for other users' ids). */
async function findOwnComparison(id, userId, notFoundMessage = 'Comparison not found') {
  if (!mongoose.isValidObjectId(id)) throw new AppError(notFoundMessage, 404);
  const comparison = await Comparison.findOne({ _id: id, user: userId });
  if (!comparison) throw new AppError(notFoundMessage, 404);
  return comparison;
}

/**
 * Fills in the saved JD and/or resume (from the user's earlier comparisons).
 * Each saved file is downloaded again for the AI, and its Cloudinary file is reused,
 * not uploaded a second time.
 */
async function loadSavedJd(id, userId) {
  const { jd } = await findOwnComparison(id, userId, 'Saved job description not found');
  if (jd.source === 'text') return { jdSource: 'text', jdText: jd.text };
  return { jdSource: 'file', jdFile: await downloadFile(jd.file), savedJdFile: jd.file };
}

async function loadSavedResume(id, userId) {
  const { candidate } = await findOwnComparison(id, userId, 'Saved resume not found');
  return { resumeFile: await downloadFile(candidate.file), savedResumeFile: candidate.file };
}

async function withSavedDocuments(input, userId) {
  const [savedJd, savedResume] = await Promise.all([
    input.jdFromId ? loadSavedJd(input.jdFromId, userId) : null,
    input.resumeFromId ? loadSavedResume(input.resumeFromId, userId) : null,
  ]);
  return { ...input, ...savedJd, ...savedResume };
}

/** Uploads the new files (null = nothing to upload); if one fails, removes the other. */
async function uploadFiles(jdFile, resumeFile) {
  const uploads = await Promise.allSettled([
    jdFile ? uploadBuffer(jdFile, 'jds') : Promise.resolve(null),
    resumeFile ? uploadBuffer(resumeFile, 'resumes') : Promise.resolve(null),
  ]);

  const failed = uploads.find((u) => u.status === 'rejected');
  if (failed) {
    await Promise.allSettled(
      uploads.filter((u) => u.status === 'fulfilled' && u.value).map((u) => deleteFile(u.value.publicId)),
    );
    console.error('Cloudinary upload failed:', failed.reason);
    throw new AppError('Could not save the files. Please try again.', 502);
  }
  return { jdUpload: uploads[0].value, resumeUpload: uploads[1].value };
}

// POST /api/comparisons
export const createComparison = asyncHandler(async (req, res) => {
  const startedAt = Date.now();

  // 1. Validate, then load a saved JD or resume if one was picked
  const checked = validateComparisonInput(req.files, req.body);
  if (checked.error) throw new AppError(checked.error, 400);
  const input = await withSavedDocuments(checked, req.user._id);

  // 2–3. One Gemini call (rejects non-JD / non-resume files)
  const analysis = await analyzeMatch(input);

  // 4. Score (never from the AI)
  const scores = calculateScore({
    skills: analysis.skills,
    experienceMin: analysis.jd.experienceMin,
    experienceMax: analysis.jd.experienceMax,
    candidateYears: analysis.candidate.totalExperienceYears,
    qualificationFit: analysis.qualificationFit,
  });

  // 5. Upload new files only after the AI succeeded (a saved file is reused as it is)
  const uploaded = await uploadFiles(
    input.savedJdFile ? null : input.jdFile,
    input.savedResumeFile ? null : input.resumeFile,
  );
  const jdUpload = input.savedJdFile ?? uploaded.jdUpload;
  const resumeUpload = input.savedResumeFile ?? uploaded.resumeUpload;

  // 6. Save
  try {
    const comparison = await Comparison.create({
      user: req.user._id,
      jd: {
        ...analysis.jd,
        source: input.jdSource,
        ...(input.jdSource === 'text' ? { text: input.jdText } : { file: jdUpload }),
      },
      candidate: { ...analysis.candidate, file: resumeUpload },
      result: {
        ...scores,
        skills: analysis.skills,
        summary: analysis.summary,
        suggestions: analysis.suggestions,
      },
      aiModel: analysis.model,
      durationMs: Date.now() - startedAt,
    });
    res.status(201).json({ success: true, comparison });
  } catch (error) {
    await Promise.allSettled([deleteFile(uploaded.jdUpload?.publicId), deleteFile(uploaded.resumeUpload?.publicId)]);
    throw error;
  }
});

// GET /api/comparisons
export const listComparisons = asyncHandler(async (req, res) => {
  const parsed = listQuerySchema.safeParse(req.query);
  if (!parsed.success) throw new AppError(firstZodMessage(parsed.error), 400);
  const { search, verdict, minScore, maxScore, sort, page, limit } = parsed.data;

  const filter = {
    user: req.user._id,
    'result.score': { $gte: Math.min(minScore, maxScore), $lte: Math.max(minScore, maxScore) },
  };
  if (verdict !== 'all') filter['result.verdict'] = VERDICT_FILTER[verdict];
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ 'candidate.name': pattern }, { 'jd.title': pattern }];
  }

  const [items, total] = await Promise.all([
    Comparison.find(filter)
      .sort(SORTS[sort])
      .skip((page - 1) * limit)
      .limit(limit)
      .select(LIST_FIELDS)
      .lean(),
    Comparison.countDocuments(filter),
  ]);

  res.json({
    success: true,
    comparisons: items,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});

// GET /api/comparisons/stats
export const getStats = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const [summary, recent] = await Promise.all([
    Comparison.aggregate([
      { $match: { user: userId } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          averageScore: { $avg: '$result.score' },
          strong: { $sum: { $cond: [{ $eq: ['$result.verdict', 'Strong Match'] }, 1, 0] } },
          average: { $sum: { $cond: [{ $eq: ['$result.verdict', 'Average Match'] }, 1, 0] } },
          weak: { $sum: { $cond: [{ $eq: ['$result.verdict', 'Weak Match'] }, 1, 0] } },
          // Distinct documents, keyed as on the Resumes / Job descriptions pages:
          // a file by its Cloudinary id, a pasted JD by its text.
          resumeKeys: { $addToSet: '$candidate.file.publicId' },
          jdKeys: { $addToSet: { $ifNull: ['$jd.file.publicId', { $concat: ['text:', { $ifNull: ['$jd.text', ''] }] }] } },
        },
      },
      {
        $project: {
          total: 1,
          averageScore: 1,
          strong: 1,
          average: 1,
          weak: 1,
          resumes: { $size: { $filter: { input: '$resumeKeys', cond: { $ne: ['$$this', null] } } } },
          jds: { $size: '$jdKeys' },
        },
      },
    ]),
    Comparison.find({ user: userId }).sort({ createdAt: -1 }).limit(5).select(LIST_FIELDS).lean(),
  ]);

  const stats = summary[0] ?? { total: 0, averageScore: 0, strong: 0, average: 0, weak: 0, resumes: 0, jds: 0 };

  res.json({
    success: true,
    stats: {
      total: stats.total,
      averageScore: Math.round(stats.averageScore ?? 0),
      verdictCounts: { strong: stats.strong, average: stats.average, weak: stats.weak },
      savedCounts: { resumes: stats.resumes, jds: stats.jds },
    },
    recent,
  });
});

// GET /api/comparisons/saved?kind=jd|resume
// The JDs or resumes from the user's earlier comparisons, newest first, each listed once,
// with how often each was used and its best match score.
export const listSaved = asyncHandler(async (req, res) => {
  const kind = req.query.kind === 'resume' ? 'resume' : 'jd';
  const fields =
    kind === 'jd'
      ? 'jd.title jd.company jd.source jd.text jd.file createdAt result.score'
      : 'candidate.name candidate.currentRole candidate.file createdAt result.score';

  const rows = await Comparison.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(500).select(fields).lean();

  const items = new Map();
  for (const row of rows) {
    const key = kind === 'jd' ? row.jd.file?.publicId ?? `text:${row.jd.text}` : row.candidate.file?.publicId;
    if (!key) continue;
    if (items.has(key)) {
      const item = items.get(key);
      item.uses += 1;
      item.ids.push(row._id);
      item.bestScore = Math.max(item.bestScore, row.result.score);
      continue;
    }
    items.set(
      key,
      kind === 'jd'
        ? {
            id: row._id,
            title: row.jd.title || 'Untitled role',
            subtitle: row.jd.company,
            fileName: row.jd.source === 'file' ? row.jd.file?.originalName : 'Pasted text',
            url: row.jd.file?.url ?? null,
            lastUsed: row.createdAt,
            bestScore: row.result.score,
            uses: 1,
            ids: [row._id], // every comparison that used this document
          }
        : {
            id: row._id,
            title: row.candidate.name || 'Unnamed candidate',
            subtitle: row.candidate.currentRole,
            fileName: row.candidate.file?.originalName,
            url: row.candidate.file?.url ?? null,
            lastUsed: row.createdAt,
            bestScore: row.result.score,
            uses: 1,
            ids: [row._id], // every comparison that used this document
          },
    );
  }

  res.json({ success: true, items: [...items.values()] });
});

// GET /api/comparisons/:id
export const getComparison = asyncHandler(async (req, res) => {
  const comparison = await findOwnComparison(req.params.id, req.user._id);
  res.json({ success: true, comparison });
});

// DELETE /api/comparisons/:id
export const deleteComparison = asyncHandler(async (req, res) => {
  const comparison = await findOwnComparison(req.params.id, req.user._id);

  // A saved JD or resume can be shared by several comparisons: keep the file
  // while another comparison still uses it.
  const stillUsed = (publicId) =>
    Comparison.exists({
      _id: { $ne: comparison._id },
      $or: [{ 'jd.file.publicId': publicId }, { 'candidate.file.publicId': publicId }],
    });
  const deleteIfUnused = async (publicId) => {
    if (publicId && !(await stillUsed(publicId))) await deleteFile(publicId);
  };

  await Promise.all([deleteIfUnused(comparison.jd.file?.publicId), deleteIfUnused(comparison.candidate.file?.publicId)]);
  await comparison.deleteOne();

  res.json({ success: true, message: 'Comparison deleted' });
});
