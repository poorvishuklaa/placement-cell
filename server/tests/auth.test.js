import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app, createUsers, loginAs, setupDb, teardownDb } from './helpers.js';

beforeAll(async () => {
  await setupDb();
  await createUsers();
});
afterAll(teardownDb);

describe('auth', () => {
  it('logs in with email and sets an httpOnly cookie', async () => {
    const res = await request(app).post('/api/auth/login').send({ identifier: 'admin@test.dev', password: 'Admin@123' });
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('admin');
    expect(res.body.user.password).toBeUndefined();
    expect(res.headers['set-cookie'][0]).toMatch(/token=.+HttpOnly/i);
  });

  it('lets students log in with a lowercase register number', async () => {
    const res = await request(app).post('/api/auth/login').send({ identifier: '22cs001', password: 'Student@123' });
    expect(res.status).toBe(200);
    expect(res.body.user.registerNumber).toBe('22CS001');
  });

  it('rejects a wrong password with a generic message', async () => {
    const res = await request(app).post('/api/auth/login').send({ identifier: 'admin@test.dev', password: 'wrong' });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid credentials');
  });

  it('returns user=null for /me without a session', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(200);
    expect(res.body.user).toBeNull();
  });

  it('blocks protected routes without a session', async () => {
    expect((await request(app).get('/api/drives')).status).toBe(401);
  });

  it('enforces roles', async () => {
    const student = await loginAs('22CS001', 'Student@123');
    expect((await student.get('/api/students')).status).toBe(403);
    expect((await student.get('/api/stats')).status).toBe(403);
    const execom = await loginAs('exe@test.dev', 'Execom@123');
    expect((await execom.get('/api/students')).status).toBe(200);
    expect((await execom.post('/api/drives').send({})).status).toBe(403);
  });

  it('changes password and validates strength', async () => {
    const agent = await loginAs('stu@test.dev', 'Student@123');
    const weak = await agent.patch('/api/auth/password').send({ currentPassword: 'Student@123', newPassword: 'short' });
    expect(weak.status).toBe(400);
    const ok = await agent.patch('/api/auth/password').send({ currentPassword: 'Student@123', newPassword: 'NewPass123' });
    expect(ok.status).toBe(200);
    await loginAs('stu@test.dev', 'NewPass123');
  });
});
