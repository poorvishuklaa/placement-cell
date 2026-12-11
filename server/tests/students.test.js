import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Placement } from '../src/models/index.js';
import { createUsers, loginAs, setupDb, teardownDb } from './helpers.js';

let admin;
let ids;

beforeAll(async () => {
  await setupDb();
  ids = await createUsers();
  admin = await loginAs('admin@test.dev', 'Admin@123');
});
afterAll(teardownDb);

describe('students', () => {
  it('creates a student with a temporary password that must be changed', async () => {
    const res = await admin.post('/api/students').send({ name: 'New Kid', email: 'new@test.dev', registerNumber: '22it050', branch: 'IT', batch: 2026 });
    expect(res.status).toBe(201);
    expect(res.body.student.registerNumber).toBe('22IT050');
    expect(res.body.tempPassword).toBeTruthy(); // returned because SMTP is not configured

    const agent = await loginAs('22IT050', res.body.tempPassword);
    const me = await agent.get('/api/auth/me');
    expect(me.body.user.mustChangePassword).toBe(true);
  });

  it('rejects duplicates with 409', async () => {
    const res = await admin.post('/api/students').send({ name: 'Dup', email: 'stu@test.dev', registerNumber: '22CS999', branch: 'CSE', batch: 2026 });
    expect(res.status).toBe(409);
  });

  it('bulk imports and reports bad rows', async () => {
    const res = await admin.post('/api/students/bulk').send({
      students: [
        { name: 'Bulk One', email: 'b1@test.dev', registerNumber: '22EC101', branch: 'ECE', batch: 2026 },
        { name: 'Bulk Dup', email: 'b2@test.dev', registerNumber: '22CS001', branch: 'CSE', batch: 2026 },
        { name: 'Bad Row', email: 'not-an-email', registerNumber: '22EC102', branch: 'ECE', batch: 2026 },
      ],
    });
    expect(res.status).toBe(201);
    expect(res.body.created).toBe(1);
    expect(res.body.failed.map((f) => f.row)).toEqual([2, 3]);
    expect(res.body.failed[0].message).toMatch(/register number/);
  });

  it('filters by placement status using the aggregation pipeline', async () => {
    await Placement.create({ student: ids.student._id, company: 'Acme', ctc: 10, verified: true });
    const placed = await admin.get('/api/students?placed=true');
    expect(placed.body.items.map((s) => s.registerNumber)).toEqual(['22CS001']);
    expect(placed.body.items[0]).toMatchObject({ offerCount: 1, bestCtc: 10 });

    const search = await admin.get('/api/students?search=low');
    expect(search.body.total).toBe(1);
  });

  it('lets students edit only allowed profile fields', async () => {
    const agent = await loginAs('22ME001', 'Student@123');
    const res = await agent.patch('/api/students/me').send({ cgpa: 7.4, skills: ['CAD'], registerNumber: 'HACKED' });
    expect(res.status).toBe(200);
    expect(res.body.student.cgpa).toBe(7.4);
    expect(res.body.student.registerNumber).toBe('22ME001');
  });

  it('computes dashboard stats', async () => {
    const res = await admin.get('/api/stats');
    expect(res.status).toBe(200);
    expect(res.body.totals.placedStudents).toBe(1);
    expect(res.body.byBranch.find((b) => b.branch === 'CSE')).toMatchObject({ placed: 1 });
    expect(res.body.topRecruiters[0]).toMatchObject({ company: 'Acme', offers: 1 });
  });

  it('cleans up related data when a student is deleted', async () => {
    await admin.delete(`/api/students/${ids.student._id}`);
    expect(await Placement.countDocuments({ student: ids.student._id })).toBe(0);
  });
});
