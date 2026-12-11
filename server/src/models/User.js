import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

export const ROLES = ['admin', 'execom', 'student'];
export const BRANCHES = ['CSE', 'IT', 'ECE', 'EEE', 'ME', 'CE', 'AI&DS'];

const { Schema } = mongoose;

/**
 * Base user. Admins, execom members and students share one `users` collection
 * and are told apart by the `role` discriminator key.
 */
const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    mustChangePassword: { type: Boolean, default: false },
    lastLoginAt: Date,
  },
  { timestamps: true, discriminatorKey: 'role' },
);

// Indexes for the whole `users` collection. Mongoose does not build indexes
// declared on discriminator schemas, so student indexes live here.
// Sparse: only students have a register number, so other users are skipped.
userSchema.index({ registerNumber: 1 }, { unique: true, sparse: true });
userSchema.index({ role: 1, batch: -1, branch: 1 });

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = function comparePassword(plain) {
  return bcrypt.compare(plain, this.password);
};

userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

export const User = mongoose.model('User', userSchema);

export const Admin = User.discriminator('admin', new Schema({}));

export const Execom = User.discriminator(
  'execom',
  new Schema({ designation: { type: String, required: true, trim: true } }),
);

const markSchema = new Schema({ percentage: Number, cgpa: Number }, { _id: false });

export const Student = User.discriminator(
  'student',
  new Schema({
    registerNumber: { type: String, required: true, uppercase: true, trim: true },
    branch: { type: String, enum: BRANCHES, required: true },
    batch: { type: Number, required: true }, // pass-out year
    phone: String,
    gender: { type: String, enum: ['Male', 'Female', 'Other'] },
    dateOfBirth: Date,
    cgpa: { type: Number, min: 0, max: 10 },
    backlogs: { type: Number, min: 0, default: 0 },
    tenth: markSchema,
    twelfth: markSchema,
    skills: [String],
    resumeUrl: String,
    linkedinUrl: String,
    address: { line1: String, city: String, state: String, zip: String },
  }),
);
