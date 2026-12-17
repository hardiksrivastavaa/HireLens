import mongoose from 'mongoose';

/**
 * A HireLens user. Sign-in itself is handled by Clerk; this record links the
 * Clerk user (clerkId) to their comparisons. No passwords are stored here.
 */
const userSchema = new mongoose.Schema(
  {
    clerkId: { type: String, unique: true, sparse: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
  },
  { timestamps: true },
);

userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password; // accounts from before Clerk may still have an old hash
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('User', userSchema);
