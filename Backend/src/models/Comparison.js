import mongoose from 'mongoose';

const fileSchema = new mongoose.Schema(
  {
    url: String,
    publicId: String,
    originalName: String,
  },
  { _id: false },
);

const skillSchema = new mongoose.Schema(
  {
    skill: { type: String, required: true },
    type: { type: String, enum: ['required', 'preferred'], required: true },
    status: { type: String, enum: ['matched', 'similar', 'partial', 'missing'], required: true },
    evidence: { type: String, default: '' },
  },
  { _id: false },
);

const comparisonSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },

    jd: {
      title: { type: String, default: null },
      company: { type: String, default: null },
      requiredSkills: { type: [String], default: [] },
      preferredSkills: { type: [String], default: [] },
      experienceMin: { type: Number, default: null },
      experienceMax: { type: Number, default: null },
      qualification: { type: String, default: null },
      source: { type: String, enum: ['file', 'text'], required: true },
      text: { type: String, default: undefined },
      file: { type: fileSchema, default: undefined },
    },

    candidate: {
      name: { type: String, default: null },
      email: { type: String, default: null },
      phone: { type: String, default: null },
      currentRole: { type: String, default: null },
      qualification: { type: String, default: null },
      totalExperienceYears: { type: Number, default: null },
      file: { type: fileSchema, required: true },
    },

    result: {
      score: { type: Number, min: 0, max: 100, required: true, index: true },
      verdict: {
        type: String,
        enum: ['Strong Match', 'Average Match', 'Weak Match'],
        required: true,
        index: true,
      },
      skillScore: { type: Number, min: 0, max: 100 },
      experienceScore: { type: Number, min: 0, max: 100 },
      qualificationScore: { type: Number, min: 0, max: 100 },
      skills: { type: [skillSchema], default: [] },
      experienceFit: { type: String, enum: ['under', 'match', 'over', 'not_required'] },
      qualificationFit: {
        type: String,
        enum: ['meets', 'related', 'does_not_meet', 'not_required'],
      },
      summary: { type: String, default: '' },
      suggestions: {
        type: [String],
        default: [],
        validate: [(list) => list.length <= 3, 'At most 3 suggestions'],
      },
    },

    aiModel: { type: String },
    durationMs: { type: Number },
  },
  { timestamps: true },
);

comparisonSchema.index({ user: 1, createdAt: -1 });

comparisonSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('Comparison', comparisonSchema);
