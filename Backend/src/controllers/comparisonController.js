import mongoose from 'mongoose';
import Comparison from '../models/Comparison.js';
import { AppError, asyncHandler } from '../utils/errorHandler.js';
import { validateComparisonInput, listQuerySchema, firstZodMessage } from '../utils/validators.js';
import { calculateScore } from '../utils/scoreCalculator.js';
import { analyzeMatch, AI_MODEL } from '../services/ai/matchService.js';
import { uploadBuffer, deleteFile } from '../config/cloudinary.js';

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
async function findOwnComparison(id, userId) {
  if (!mongoose.isValidObjectId(id)) throw new AppError('Comparison not found', 404);
  const comparison = await Comparison.findOne({ _id: id, user: userId });
  if (!comparison) throw new AppError('Comparison not found', 404);
  return comparison;
}

/** Uploads both files; if one fails, removes the other so nothing is left behind. */
async function uploadFiles(jdFile, resumeFile) {
  const uploads = await Promise.allSettled([
    jdFile ? uploadBuffer(jdFile, 'jds') : Promise.resolve(null),
    uploadBuffer(resumeFile, 'resumes'),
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

  // 1. Validate
  const input = validateComparisonInput(req.files, req.body);
  if (input.error) throw new AppError(input.error, 400);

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

  // 5. Upload files only after the AI succeeded
  const { jdUpload, resumeUpload } = await uploadFiles(input.jdFile, input.resumeFile);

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
      aiModel: AI_MODEL,
      durationMs: Date.now() - startedAt,
    });
    res.status(201).json({ success: true, comparison });
  } catch (error) {
    await Promise.allSettled([deleteFile(jdUpload?.publicId), deleteFile(resumeUpload.publicId)]);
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
        },
      },
    ]),
    Comparison.find({ user: userId }).sort({ createdAt: -1 }).limit(5).select(LIST_FIELDS).lean(),
  ]);

  const stats = summary[0] ?? { total: 0, averageScore: 0, strong: 0, average: 0, weak: 0 };

  res.json({
    success: true,
    stats: {
      total: stats.total,
      averageScore: Math.round(stats.averageScore ?? 0),
      verdictCounts: { strong: stats.strong, average: stats.average, weak: stats.weak },
    },
    recent,
  });
});

// GET /api/comparisons/:id
export const getComparison = asyncHandler(async (req, res) => {
  const comparison = await findOwnComparison(req.params.id, req.user._id);
  res.json({ success: true, comparison });
});

// DELETE /api/comparisons/:id
export const deleteComparison = asyncHandler(async (req, res) => {
  const comparison = await findOwnComparison(req.params.id, req.user._id);

  await Promise.all([
    deleteFile(comparison.jd.file?.publicId),
    deleteFile(comparison.candidate.file?.publicId),
  ]);
  await comparison.deleteOne();

  res.json({ success: true, message: 'Comparison deleted' });
});
