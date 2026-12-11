import crypto from 'node:crypto';

/** Readable temporary password, e.g. "Kx7m-Q2pd-8ZtR" (always has a letter and a digit). */
export function generateTempPassword() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  const bytes = crypto.randomBytes(12);
  const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]);
  chars[0] = 'K';
  chars[1] = String(2 + (bytes[1] % 8));
  return `${chars.slice(0, 4).join('')}-${chars.slice(4, 8).join('')}-${chars.slice(8, 12).join('')}`;
}
