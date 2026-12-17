import { asyncHandler } from '../utils/errorHandler.js';

/**
 * Returns the signed-in user. Sign-up, sign-in and sign-out happen in Clerk;
 * the first call here also creates (or links) the HireLens user record.
 */
export const me = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user.toJSON() });
});
