import mongoose from 'mongoose';

const alumniSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: String,
    batch: Number,
    branch: String,
    company: String,
    designation: String,
    ctc: Number,
    linkedinUrl: String,
    willingToMentor: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const Alumni = mongoose.model('Alumni', alumniSchema);
