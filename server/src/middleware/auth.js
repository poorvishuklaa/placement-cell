import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/index.js';
import { HttpError } from '../utils/httpError.js';

export const COOKIE_NAME = 'token';

export const cookieOptions = () => ({
  httpOnly: true,
  secure: env.isProd,
  // Same-origin in production (Express serves the React build), so 'lax' is enough.
  // If the client is hosted elsewhere, cross-site cookies need 'none' + secure.
  sameSite: env.clientUrl && env.isProd ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
});

export const signToken = (user) =>
  jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

/** Verifies the JWT cookie and loads the user into req.user. */
export async function authenticate(req, _res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) throw new HttpError(401, 'Please log in to continue');
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new HttpError(401, 'Your session has expired, please log in again');
  }
  const user = await User.findById(payload.sub).select('+password');
  if (!user) throw new HttpError(401, 'Account no longer exists');
  req.user = user;
  next();
}

/** Role-based access control: authorize('admin', 'execom') */
export const authorize =
  (...roles) =>
  (req, _res, next) => {
    if (!roles.includes(req.user?.role)) throw new HttpError(403, 'You do not have access to this action');
    next();
  };
