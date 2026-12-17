import { rateLimit } from 'express-rate-limit';

const FIFTEEN_MINUTES = 15 * 60 * 1000;

const limitMessage = (message) => ({ success: false, message });

/** New comparisons: 10 per logged-in user per 15 minutes (AI calls cost money). */
export const comparisonLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  // Runs after `protect`, so req.user is always set here.
  keyGenerator: (req) => req.user._id.toString(),
  message: limitMessage('You can run 10 comparisons every 15 minutes. Please wait a little.'),
});
