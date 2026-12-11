import { Router } from 'express';
import { z } from 'zod';
import { rateLimit } from 'express-rate-limit';
import { User } from '../models/index.js';
import { env } from '../config/env.js';
import { validate } from '../middleware/validate.js';
import { authenticate, signToken, cookieOptions, COOKIE_NAME } from '../middleware/auth.js';
import { HttpError } from '../utils/httpError.js';
import { password } from '../utils/schemas.js';

const router = Router();

// Slow down password guessing: 10 attempts per 15 minutes per IP
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.isTest ? 1000 : 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many login attempts, try again in 15 minutes' },
});

const loginSchema = z.object({
  // Students can use email or register number; staff use email
  identifier: z.string().trim().min(3).max(100),
  password: z.string().min(1).max(100),
});

router.post('/login', loginLimiter, validate({ body: loginSchema }), async (req, res) => {
  const { identifier, password: plain } = req.body;
  const user = await User.findOne({
    $or: [{ email: identifier.toLowerCase() }, { registerNumber: identifier.toUpperCase() }],
  })
    // registerNumber lives on the Student discriminator, not the base User schema
    .setOptions({ strictQuery: false })
    .select('+password');

  if (!user || !(await user.comparePassword(plain))) {
    throw new HttpError(401, 'Invalid credentials');
  }
  user.lastLoginAt = new Date();
  await user.save();

  res.cookie(COOKIE_NAME, signToken(user), cookieOptions());
  res.json({ user });
});

router.post('/logout', (_req, res) => {
  const { maxAge, ...opts } = cookieOptions();
  res.clearCookie(COOKIE_NAME, opts);
  res.json({ message: 'Logged out' });
});

// Session check used by the SPA on load: 200 with user=null when logged out (no noisy 401)
router.get('/me', async (req, res, next) => {
  if (!req.cookies?.[COOKIE_NAME]) return res.json({ user: null });
  try {
    await authenticate(req, res, () => {});
    res.json({ user: req.user });
  } catch {
    res.json({ user: null });
  }
});

router.patch(
  '/password',
  authenticate,
  validate({ body: z.object({ currentPassword: z.string().min(1), newPassword: password }) }),
  async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    if (!(await req.user.comparePassword(currentPassword))) {
      throw new HttpError(400, 'Current password is incorrect');
    }
    req.user.password = newPassword;
    req.user.mustChangePassword = false;
    await req.user.save();
    res.json({ message: 'Password updated' });
  },
);

export default router;
