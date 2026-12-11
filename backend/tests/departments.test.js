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

describe('Department API Tests', () => {
  let ctx;
  let adminToken;
  let patientToken;

  before(async () => {
    ctx = await setupTestServer();
  });

  beforeEach(async () => {
    await cleanTestCollections();
    const [admin, patient] = await User.create([
      { name: 'Admin Dept', phone: '9300000001', password: 'Password123', role: 'admin' },
      { name: 'Patient Dept', phone: '9300000002', password: 'Password123', role: 'patient' },
    ]);
    adminToken = signToken(admin);
    patientToken = signToken(patient);
  });

  after(async () => {
    await teardownTestServer(ctx);
  });

  it('lists active departments publicly and hides inactive ones from public list', async () => {
    await Department.create([
      { name: 'General Medicine', code: 'GM', isActive: true },
      { name: 'Archived Unit', code: 'AR', isActive: false },
    ]);

    const pubRes = await request(ctx.app).get('/api/departments');
    assert.equal(pubRes.status, 200);
    assert.equal(pubRes.body.count, 1);
    assert.equal(pubRes.body.departments[0].code, 'GM');

    const adminAllRes = await request(ctx.app)
      .get('/api/departments/all')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(adminAllRes.status, 200);
    assert.equal(adminAllRes.body.count, 2);
  });

  it('allows admin to create, update, pause/resume, and deactivate departments', async () => {
    const createRes = await request(ctx.app)
      .post('/api/departments')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Dental', code: 'dn', avgConsultationMinutes: 15 });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.department.code, 'DN');

    const deptId = createRes.body.department._id;

    const updateRes = await request(ctx.app)
      .put(`/api/departments/${deptId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ avgConsultationMinutes: 20, description: 'Oral care' });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.department.avgConsultationMinutes, 20);

    const pauseRes = await request(ctx.app)
      .patch(`/api/departments/${deptId}/queue-status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isQueuePaused: true });
    assert.equal(pauseRes.status, 200);
    assert.equal(pauseRes.body.department.isQueuePaused, true);

    const statusRes = await request(ctx.app)
      .patch(`/api/departments/${deptId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    assert.equal(statusRes.status, 200);
    assert.equal(statusRes.body.department.isActive, false);
  });

  it('rejects invalid department payloads and unauthorized users', async () => {
    const unauth = await request(ctx.app)
      .post('/api/departments')
      .send({ name: 'ENT', code: 'ENT' });
    assert.equal(unauth.status, 401);

    const forbidden = await request(ctx.app)
      .post('/api/departments')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ name: 'ENT', code: 'ENT' });
    assert.equal(forbidden.status, 403);

    const invalid = await request(ctx.app)
      .post('/api/departments')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'X', code: 'TOOLONGCODE' });
    assert.equal(invalid.status, 400);
  });
});
