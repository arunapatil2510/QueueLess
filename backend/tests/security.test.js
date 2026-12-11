import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import Department from '../src/models/Department.js';
import User from '../src/models/User.js';
import { signToken } from '../src/utils/jwtHelper.js';
import {
  cleanTestCollections,
  setupTestServer,
  teardownTestServer,
} from './helpers/testSetup.js';

describe('Backend Security Tests', () => {
  let ctx;
  let dept;
  let pat1;
  let pat2;
  let pat1Token;
  let pat2Token;

  before(async () => {
    ctx = await setupTestServer();
  });

  beforeEach(async () => {
    await cleanTestCollections();
    dept = await Department.create({
      name: 'Dental',
      code: 'DN',
      avgConsultationMinutes: 15,
    });
    [pat1, pat2] = await User.create([
      { name: 'Pat One', phone: '9700000001', password: 'Password123', role: 'patient' },
      { name: 'Pat Two', phone: '9700000002', password: 'Password123', role: 'patient' },
    ]);
    pat1Token = signToken(pat1);
    pat2Token = signToken(pat2);
  });

  after(async () => {
    await teardownTestServer(ctx);
  });

  it('rejects NoSQL injection payloads on login', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/login')
      .send({
        phone: { $ne: '' },
        password: { $ne: '' },
      });

    assert.notEqual(res.status, 200);
    assert.ok(res.status === 400 || res.status === 401);
  });

  it('prevents cross-patient token access/cancellation and ignores client-supplied patientId', async () => {
    const bookRes = await request(ctx.app)
      .post('/api/tokens')
      .set('Authorization', `Bearer ${pat1Token}`)
      .send({
        departmentId: dept._id,
        patientId: pat2._id, // attempted spoofing
      });

    assert.equal(bookRes.status, 201);
    assert.equal(
      String(bookRes.body.token.patient?._id || bookRes.body.token.patient),
      String(pat1._id)
    );

    const tokenId = bookRes.body.token._id;

    const viewRes = await request(ctx.app)
      .get(`/api/tokens/${tokenId}`)
      .set('Authorization', `Bearer ${pat2Token}`);
    assert.equal(viewRes.status, 403);

    const cancelRes = await request(ctx.app)
      .patch(`/api/tokens/${tokenId}/cancel`)
      .set('Authorization', `Bearer ${pat2Token}`);
    assert.equal(cancelRes.status, 403);
  });

  it('blocks patients from admin and staff endpoints', async () => {
    const statsRes = await request(ctx.app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${pat1Token}`);
    assert.equal(statsRes.status, 403);

    const createStaffRes = await request(ctx.app)
      .post('/api/admin/staff')
      .set('Authorization', `Bearer ${pat1Token}`)
      .send({ name: 'Rogue', phone: '9700000099', password: 'Password123', role: 'doctor' });
    assert.equal(createStaffRes.status, 403);
  });

  it('rejects oversized JSON request payloads', async () => {
    const hugeString = 'x'.repeat(250 * 1024);
    const res = await request(ctx.app)
      .post('/api/auth/login')
      .send({ phone: hugeString, password: 'Password123' });

    assert.equal(res.status, 413);
  });

  it('blocks upload path traversal attempts', async () => {
    const res = await request(ctx.app).get('/uploads/%2e%2e/.env');
    assert.notEqual(res.status, 200);
    assert.ok(res.status === 404 || res.status === 400);
  });
});
