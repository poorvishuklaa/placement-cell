import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createUsers, day, loginAs, setupDb, teardownDb } from './helpers.js';

let admin;
let student;
let weak;
let driveId;

beforeAll(async () => {
  await setupDb();
  await createUsers();
  admin = await loginAs('admin@test.dev', 'Admin@123');
  student = await loginAs('22CS001', 'Student@123');
  weak = await loginAs('22ME001', 'Student@123');
});
afterAll(teardownDb);

const drive = {
  company: 'Acme Corp',
  role: 'Software Engineer',
  description: 'Build things that matter at Acme.',
  ctc: 12,
  driveDate: day(10),
  lastDateToApply: day(7),
  eligibility: { branches: ['CSE', 'IT'], batch: 2026, minCgpa: 7, maxBacklogs: 0 },
};

describe('drives', () => {
  it('validates the drive body', async () => {
    const res = await admin.post('/api/drives').send({ ...drive, lastDateToApply: day(20) });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/lastDateToApply/);
  });

  it('lets the admin create a drive', async () => {
    const res = await admin.post('/api/drives').send(drive);
    expect(res.status).toBe(201);
    driveId = res.body.drive._id;
  });

  it('shows students their eligibility', async () => {
    const ok = await student.get('/api/drives?status=upcoming');
    expect(ok.body.items[0]).toMatchObject({ isEligible: true, hasApplied: false });
    expect(ok.body.items[0].applicants).toBeUndefined();

    const no = await weak.get('/api/drives');
    expect(no.body.items[0].isEligible).toBe(false);
    expect(no.body.items[0].eligibilityGaps).toEqual(expect.arrayContaining(['Branch must be CSE/IT', 'CGPA below 7']));
  });

  it('lets eligible students apply once, and blocks ineligible ones', async () => {
    expect((await student.post(`/api/drives/${driveId}/apply`)).status).toBe(200);
    expect((await student.post(`/api/drives/${driveId}/apply`)).status).toBe(200); // idempotent
    expect((await weak.post(`/api/drives/${driveId}/apply`)).status).toBe(403);

    const list = await admin.get(`/api/drives/${driveId}/applicants`);
    expect(list.body.applicants).toHaveLength(1);
    expect(list.body.applicants[0].registerNumber).toBe('22CS001');
  });

  it('exports applicants as CSV', async () => {
    const res = await admin.get(`/api/drives/${driveId}/applicants?format=csv`);
    expect(res.headers['content-type']).toMatch(/text\/csv/);
    expect(res.text.split('\n')[1]).toContain('22CS001');
  });

  it('lets students withdraw', async () => {
    await student.delete(`/api/drives/${driveId}/apply`);
    const res = await student.get(`/api/drives/${driveId}`);
    expect(res.body.drive.hasApplied).toBe(false);
  });

  it('returns 400 for a malformed id and 404 for a missing drive', async () => {
    expect((await admin.get('/api/drives/not-an-id')).status).toBe(400);
    expect((await admin.get('/api/drives/6650f0c2a3b4c5d6e7f80910')).status).toBe(404);
  });
});
