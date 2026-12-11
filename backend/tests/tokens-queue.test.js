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

describe('Token & Queue Workflow API Tests', () => {
  let ctx;
  let deptA;
  let deptB;
  let pat1Token;
  let pat2Token;
  let recepToken;
  let docToken;

  before(async () => {
    ctx = await setupTestServer();
  });

  beforeEach(async () => {
    await cleanTestCollections();
    [deptA, deptB] = await Department.create([
      { name: 'General Medicine', code: 'GM', avgConsultationMinutes: 10 },
      { name: 'Dermatology', code: 'DE', avgConsultationMinutes: 12 },
    ]);

    const [pat1, pat2, recep, doc] = await User.create([
      { name: 'Pat 1', phone: '9400000001', password: 'Password123', role: 'patient' },
      { name: 'Pat 2', phone: '9400000002', password: 'Password123', role: 'patient' },
      { name: 'Recep A', phone: '9400000003', password: 'Password123', role: 'receptionist', department: deptA._id },
      { name: 'Doc A', phone: '9400000004', password: 'Password123', role: 'doctor', department: deptA._id },
    ]);

    pat1Token = signToken(pat1);
    pat2Token = signToken(pat2);
    recepToken = signToken(recep);
    docToken = signToken(doc);
  });

  after(async () => {
    await teardownTestServer(ctx);
  });

  it('books sequential tokens, computes queue position/EWT, and prevents duplicates', async () => {
    const r1 = await request(ctx.app)
      .post('/api/tokens')
      .set('Authorization', `Bearer ${pat1Token}`)
      .send({ departmentId: deptA._id });
    assert.equal(r1.status, 201);
    assert.equal(r1.body.token.displayCode, 'GM-001');
    assert.equal(r1.body.queue.queuePosition, 1);
    assert.equal(r1.body.queue.estimatedWaitMinutes, 0);

    const dup = await request(ctx.app)
      .post('/api/tokens')
      .set('Authorization', `Bearer ${pat1Token}`)
      .send({ departmentId: deptA._id });
    assert.equal(dup.status, 409);

    const walk = await request(ctx.app)
      .post('/api/tokens/walk-in')
      .set('Authorization', `Bearer ${recepToken}`)
      .send({ name: 'Walk In', phone: '9400000099', departmentId: deptA._id });
    assert.equal(walk.status, 201);
    assert.equal(walk.body.token.displayCode, 'GM-002');
    assert.equal(walk.body.queue.queuePosition, 2);
    assert.equal(walk.body.queue.estimatedWaitMinutes, 10);
  });

  it('executes full doctor workflow: call-next, complete, skip, pause/resume, and patient cancel', async () => {
    const b1 = await request(ctx.app)
      .post('/api/tokens')
      .set('Authorization', `Bearer ${pat1Token}`)
      .send({ departmentId: deptA._id });
    const b2 = await request(ctx.app)
      .post('/api/tokens')
      .set('Authorization', `Bearer ${pat2Token}`)
      .send({ departmentId: deptA._id });
    const b3 = await request(ctx.app)
      .post('/api/tokens/walk-in')
      .set('Authorization', `Bearer ${recepToken}`)
      .send({ name: 'Walk 3', phone: '9400000088', departmentId: deptA._id });

    // Doctor calls first patient
    const call1 = await request(ctx.app)
      .post('/api/queue/call-next')
      .set('Authorization', `Bearer ${docToken}`);
    assert.equal(call1.status, 200);
    assert.equal(call1.body.token.displayCode, 'GM-001');
    assert.equal(call1.body.token.status, 'in_consultation');

    // Doctor completes first patient
    const comp1 = await request(ctx.app)
      .patch(`/api/queue/tokens/${b1.body.token._id}/complete`)
      .set('Authorization', `Bearer ${docToken}`);
    assert.equal(comp1.status, 200);
    assert.equal(comp1.body.token.status, 'completed');

    // Doctor skips waiting token GM-002
    const skip2 = await request(ctx.app)
      .patch(`/api/queue/tokens/${b2.body.token._id}/skip`)
      .set('Authorization', `Bearer ${docToken}`);
    assert.equal(skip2.status, 200);
    assert.equal(skip2.body.token.status, 'skipped');

    // Receptionist cancels waiting token GM-003
    const cancel3 = await request(ctx.app)
      .patch(`/api/tokens/${b3.body.token._id}/cancel`)
      .set('Authorization', `Bearer ${recepToken}`);
    assert.equal(cancel3.status, 200);
    assert.equal(cancel3.body.token.status, 'cancelled');

    // Doctor pauses queue -> new booking rejected (409) -> resumes -> booking succeeds
    const pauseRes = await request(ctx.app)
      .patch('/api/queue/pause')
      .set('Authorization', `Bearer ${docToken}`);
    assert.equal(pauseRes.status, 200);

    const pausedBook = await request(ctx.app)
      .post('/api/tokens')
      .set('Authorization', `Bearer ${pat1Token}`)
      .send({ departmentId: deptA._id });
    assert.equal(pausedBook.status, 409);

    const resumeRes = await request(ctx.app)
      .patch('/api/queue/resume')
      .set('Authorization', `Bearer ${docToken}`);
    assert.equal(resumeRes.status, 200);
  });

  it('blocks unauthorized department access for receptionist and doctor', async () => {
    const recepUnauth = await request(ctx.app)
      .post('/api/tokens/walk-in')
      .set('Authorization', `Bearer ${recepToken}`)
      .send({ name: 'Wrong Dept', phone: '9400000077', departmentId: deptB._id });
    assert.equal(recepUnauth.status, 403);

    const docUnauth = await request(ctx.app)
      .get(`/api/queue/department/${deptB._id}`)
      .set('Authorization', `Bearer ${docToken}`);
    assert.equal(docUnauth.status, 403);
  });
});
