import mongoose from 'mongoose';

const { Schema } = mongoose;

const querySchema = new Schema(
  {
    question: { type: String, required: true, trim: true },
    askedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    answer: {
      text: String,
      answeredBy: { type: Schema.Types.ObjectId, ref: 'User' },
      answeredAt: Date,
    },
  },
  { timestamps: true },
);

export const Query = mongoose.model('Query', querySchema);
