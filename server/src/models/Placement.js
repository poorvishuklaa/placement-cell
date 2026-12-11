import mongoose from 'mongoose';

const { Schema } = mongoose;

const placementSchema = new Schema(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    drive: { type: Schema.Types.ObjectId, ref: 'Drive' },
    company: { type: String, required: true, trim: true },
    role: String,
    ctc: { type: Number, required: true, min: 0 }, // in LPA
    offerDate: { type: Date, default: Date.now },
    verified: { type: Boolean, default: false },
  },
  { timestamps: true },
);

// One offer per company per student
placementSchema.index({ student: 1, company: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

export const Placement = mongoose.model('Placement', placementSchema);
