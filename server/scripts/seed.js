/**
 * Wipes the database in MONGODB_URI and fills it with demo data.
 *   npm run seed
 */
import mongoose from 'mongoose';
import { env } from '../src/config/env.js';
import { connectDB } from '../src/config/db.js';
import { seedDemoData } from '../src/seed/demoData.js';

try {
  await connectDB(env.mongoUri);
  console.log(`Seeding ${mongoose.connection.name}...`);
  const r = await seedDemoData();
  console.log(`Seeded ${r.students} students, ${r.drives} drives, ${r.placements} placements.`);
  console.log('\nDemo logins:');
  console.log('  Admin   admin@placementcell.dev  / Admin@123');
  console.log('  Execom  execom@placementcell.dev / Execom@123');
  console.log('  Student 22CS001                  / Student@123');
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
