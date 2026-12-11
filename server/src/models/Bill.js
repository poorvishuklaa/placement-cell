import mongoose from 'mongoose';

const { Schema } = mongoose;

const billSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
    date: { type: Date, required: true },
    category: { type: String, enum: ['Travel', 'Food', 'Printing', 'Event', 'Other'], default: 'Other' },
    description: String,
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

export const Bill = mongoose.model('Bill', billSchema);
