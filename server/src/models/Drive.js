import mongoose from 'mongoose';

const { Schema } = mongoose;

const driveSchema = new Schema(
  {
    company: { type: String, required: true, trim: true },
    role: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    location: String,
    ctc: { type: Number, min: 0 }, // in LPA
    driveDate: { type: Date, required: true },
    lastDateToApply: { type: Date, required: true },
    contactEmail: String,
    applyUrl: String,
    eligibility: {
      branches: [String], // empty = all branches
      batch: Number,
      minCgpa: { type: Number, default: 0 },
      maxBacklogs: { type: Number, default: 0 },
      minTenth: { type: Number, default: 0 },
      minTwelfth: { type: Number, default: 0 },
    },
    applicants: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

driveSchema.index({ driveDate: -1 });
driveSchema.index({ company: 'text', role: 'text', description: 'text' });

/** Returns the list of reasons a student is NOT eligible (empty array = eligible). */
driveSchema.methods.eligibilityGaps = function eligibilityGaps(student) {
  const e = this.eligibility ?? {};
  const gaps = [];
  if (e.branches?.length && !e.branches.includes(student.branch)) gaps.push(`Branch must be ${e.branches.join('/')}`);
  if (e.batch && e.batch !== student.batch) gaps.push(`Only for ${e.batch} batch`);
  if (e.minCgpa && (student.cgpa ?? 0) < e.minCgpa) gaps.push(`CGPA below ${e.minCgpa}`);
  if ((student.backlogs ?? 0) > (e.maxBacklogs ?? 0)) gaps.push(`More than ${e.maxBacklogs ?? 0} backlogs`);
  if (e.minTenth && (student.tenth?.percentage ?? 0) < e.minTenth) gaps.push(`10th below ${e.minTenth}%`);
  if (e.minTwelfth && (student.twelfth?.percentage ?? 0) < e.minTwelfth) gaps.push(`12th below ${e.minTwelfth}%`);
  return gaps;
};

export const Drive = mongoose.model('Drive', driveSchema);
