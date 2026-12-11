import { Admin, User } from './models/index.js';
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

/**
 * For free hosting without a shell (e.g. Render free plan): when SEED_DEMO_DATA=true
 * and the database is completely empty, load the demo data once on startup.
 * It never touches a database that already has users.
 */
export async function seedIfEmpty() {
  if (process.env.SEED_DEMO_DATA !== 'true') return;
  if (await User.exists({})) return;
  const { seedDemoData } = await import('./seed/demoData.js');
  const r = await seedDemoData();
  console.log(`Empty database: loaded demo data (${r.students} students, ${r.drives} drives)`);
}
