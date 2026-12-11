import request from 'supertest';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { Admin, Execom, Student } from '../src/models/index.js';

export const app = createApp();

export async function setupDb() {
  await connectDB(process.env.MONGODB_URI);
  await mongoose.connection.dropDatabase();
  await mongoose.connection.syncIndexes();
}

export const teardownDb = async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
};

/** Returns a supertest agent that keeps the auth cookie between requests. */
export async function loginAs(identifier, password) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send({ identifier, password });
  if (res.status !== 200) throw new Error(`Login failed for ${identifier}: ${res.body.message}`);
  return agent;
}

export async function createUsers() {
  await Admin.create({ name: 'Admin', email: 'admin@test.dev', password: 'Admin@123' });
  await Execom.create({ name: 'Exe', email: 'exe@test.dev', designation: 'Coordinator', password: 'Execom@123' });
  const student = await Student.create({
    name: 'Stu Dent', email: 'stu@test.dev', password: 'Student@123', registerNumber: '22CS001', branch: 'CSE', batch: 2026, cgpa: 8.2, backlogs: 0,
  });
  const weak = await Student.create({
    name: 'Low Cgpa', email: 'low@test.dev', password: 'Student@123', registerNumber: '22ME001', branch: 'ME', batch: 2026, cgpa: 6.1, backlogs: 2,
  });
  return { student, weak };
}

export const day = (n) => new Date(Date.now() + n * 864e5).toISOString();
