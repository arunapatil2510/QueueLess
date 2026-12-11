import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import User from '../src/models/User.js';
import {
  cleanTestCollections,
  setupTestServer,
  teardownTestServer,
} from './helpers/testSetup.js';

describe('Authentication & Authorization API Tests', () => {
  let ctx;

  before(async () => {
    ctx = await setupTestServer();
  });

  beforeEach(async () => {
    await cleanTestCollections();
  });

  after(async () => {
    await teardownTestServer(ctx);
  });

  it('registers a patient publicly, hashes password, and returns JWT without password', async () => {
    const res = await request(ctx.app).post('/api/auth/register').send({
      name: 'Test Patient',
      phone: '9111111111',
      email: 'patient@test.local',
      password: 'Password123',
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.ok(res.body.token);
    assert.equal(res.body.user.role, 'patient');
    assert.equal('password' in res.body.user, false);

    const dbUser = await User.findOne({ phone: '9111111111' }).select('+password');
    assert.ok(dbUser.password.startsWith('$2'));
  });

  it('blocks non-patient roles on public registration and prevents duplicate phone', async () => {
    const blocked = await request(ctx.app).post('/api/auth/register').send({
      name: 'Fake Admin',
      phone: '9111111112',
      password: 'Password123',
      role: 'admin',
    });
    assert.equal(blocked.status, 403);

    await request(ctx.app).post('/api/auth/register').send({
      name: 'First Patient',
      phone: '9111111113',
      password: 'Password123',
    });

    const dup = await request(ctx.app).post('/api/auth/register').send({
      name: 'Second Patient',
      phone: '9111111113',
      password: 'Password123',
    });
    assert.equal(dup.status, 409);
  });

  it('authenticates all four roles (patient, receptionist, doctor, admin)', async () => {
    await User.create([
      { name: 'Pat', phone: '9200000001', email: 'pat@test.local', password: 'Password123', role: 'patient' },
      { name: 'Rec', phone: '9200000002', email: 'rec@test.local', password: 'Password123', role: 'receptionist' },
      { name: 'Doc', phone: '9200000003', email: 'doc@test.local', password: 'Password123', role: 'doctor' },
      { name: 'Adm', phone: '9200000004', email: 'adm@test.local', password: 'Password123', role: 'admin' },
    ]);

    for (const [email, expectedRole] of [
      ['pat@test.local', 'patient'],
      ['rec@test.local', 'receptionist'],
      ['doc@test.local', 'doctor'],
      ['adm@test.local', 'admin'],
    ]) {
      const res = await request(ctx.app).post('/api/auth/login').send({
        identifier: email,
        password: 'Password123',
      });
      assert.equal(res.status, 200);
      assert.equal(res.body.user.role, expectedRole);
      assert.ok(res.body.token);
      assert.equal('password' in res.body.user, false);
    }
  });

  it('rejects invalid credentials and deactivated account logins', async () => {
    await User.create([
      { name: 'Active', phone: '9200000010', email: 'active@test.local', password: 'Password123', role: 'patient' },
      { name: 'Inactive', phone: '9200000011', email: 'inactive@test.local', password: 'Password123', role: 'doctor', isActive: false },
    ]);

    const badPass = await request(ctx.app).post('/api/auth/login').send({
      identifier: 'active@test.local',
      password: 'WrongPassword',
    });
    assert.equal(badPass.status, 401);

    const inactive = await request(ctx.app).post('/api/auth/login').send({
      identifier: 'inactive@test.local',
      password: 'Password123',
    });
    assert.equal(inactive.status, 403);
  });

  it('enforces JWT validation on /api/auth/me (missing, invalid, expired, valid)', async () => {
    const user = await User.create({
      name: 'JWT User',
      phone: '9200000020',
      email: 'jwt@test.local',
      password: 'Password123',
      role: 'patient',
    });

    const missing = await request(ctx.app).get('/api/auth/me');
    assert.equal(missing.status, 401);

    const invalid = await request(ctx.app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not.a.valid.jwt');
    assert.equal(invalid.status, 401);

    const expiredToken = jwt.sign(
      { id: user._id.toString(), role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: -10 }
    );
    const expired = await request(ctx.app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);
    assert.equal(expired.status, 401);

    const loginRes = await request(ctx.app).post('/api/auth/login').send({
      identifier: 'jwt@test.local',
      password: 'Password123',
    });
    const valid = await request(ctx.app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.token}`);
    assert.equal(valid.status, 200);
    assert.equal(valid.body.user.email, 'jwt@test.local');
  });

  it('enforces role-based authorization on protected admin and doctor routes', async () => {
    const pat = await User.create({
      name: 'Pat',
      phone: '9200000030',
      password: 'Password123',
      role: 'patient',
    });
    const loginRes = await request(ctx.app).post('/api/auth/login').send({
      identifier: pat.phone,
      password: 'Password123',
    });

    const adminRes = await request(ctx.app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${loginRes.body.token}`);
    assert.equal(adminRes.status, 403);

    const docRes = await request(ctx.app)
      .post('/api/queue/call-next')
      .set('Authorization', `Bearer ${loginRes.body.token}`);
    assert.equal(docRes.status, 403);
  });
});
