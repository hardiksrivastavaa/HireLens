import { clerkClient, getAuth } from '@clerk/express';
import User from '../models/User.js';
import { AppError, asyncHandler } from '../utils/errorHandler.js';

/**
 * Finds the HireLens user for a Clerk user, creating it on first sign-in.
 * An account that existed before Clerk is linked by its (verified) email,
 * so its comparison history carries over.
 */
async function findOrCreateUser(clerkUserId) {
  const existing = await User.findOne({ clerkId: clerkUserId });
  if (existing) return existing;

  const clerkUser = await clerkClient.users.getUser(clerkUserId);
  const primary = clerkUser.emailAddresses.find((e) => e.id === clerkUser.primaryEmailAddressId);
  const email = primary?.verification?.status === 'verified' ? primary.emailAddress.toLowerCase() : null;
  const name =
    [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(' ') || clerkUser.username || email?.split('@')[0] || 'HireLens user';

  if (email) {
    const legacy = await User.findOne({ email, clerkId: { $exists: false } });
    if (legacy) {
      legacy.clerkId = clerkUserId;
      return legacy.save();
    }
  }

  try {
    return await User.create({ clerkId: clerkUserId, name, email: email ?? undefined });
  } catch (error) {
    // Two first requests can arrive at once (the dashboard loads several things);
    // if the other one created the user first, use that record.
    if (error.code === 11000) {
      const created = await User.findOne({ clerkId: clerkUserId });
      if (created) return created;
    }
    throw error;
  }
}

/**
 * Requires a signed-in Clerk user (session token in the Authorization header)
 * and puts the matching HireLens user on req.user.
 * clerkMiddleware() in app.js must run first.
 */
export const protect = asyncHandler(async (req, res, next) => {
  const { userId } = getAuth(req);
  if (!userId) throw new AppError('Please log in to continue', 401);

  req.user = await findOrCreateUser(userId);
  next();
});
