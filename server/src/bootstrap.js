import { Admin } from './models/index.js';
import { env } from './config/env.js';

/** Creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD if there is none yet. */
export async function ensureAdmin() {
  if (await Admin.exists({})) return;
  if (!env.adminEmail || !env.adminPassword) {
    console.warn('No admin account exists. Set ADMIN_EMAIL and ADMIN_PASSWORD to create one.');
    return;
  }
  await Admin.create({ name: 'Placement Officer', email: env.adminEmail, password: env.adminPassword });
  console.log(`Created admin account ${env.adminEmail}`);
}
