import User from '../models/User.js';
import Comparison from '../models/Comparison.js';
import { deleteFile } from '../config/cloudinary.js';

/**
 * Permanently deletes a HireLens user: every comparison, both uploaded files of
 * each comparison (Cloudinary), and the user record itself.
 * Used when the account is deleted in Clerk.
 */
export async function deleteUserAndData(user) {
  const comparisons = await Comparison.find({ user: user._id }).select('jd.file.publicId candidate.file.publicId');

  // allSettled: one missing file must not stop the rest from being deleted.
  await Promise.allSettled(
    comparisons.flatMap((c) => [deleteFile(c.jd?.file?.publicId), deleteFile(c.candidate?.file?.publicId)]),
  );

  await Comparison.deleteMany({ user: user._id });
  await User.deleteOne({ _id: user._id });

  return { comparisonsDeleted: comparisons.length };
}
