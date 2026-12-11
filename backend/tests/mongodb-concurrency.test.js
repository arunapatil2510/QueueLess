import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import DailyCounter from '../src/models/DailyCounter.js';
import Department from '../src/models/Department.js';
import Token from '../src/models/Token.js';
import User from '../src/models/User.js';
import { signToken } from '../src/utils/jwtHelper.js';
import { getTodayDateKey } from '../src/utils/dateHelper.js';
import {
  cleanTestCollections,
  setupTestServer,
  teardownTestServer,
} from './helpers/testSetup.js';

describe('MongoDB Schema, Indexes & Concurrency Tests', () => {
  let ctx;
  let dept;

  before(async () => {
    ctx = await setupTestServer();
  });

  beforeEach(async () => {
    await cleanTestCollections();
    dept = await Department.create({
      name: 'General Medicine',
      code: 'GM',
      avgConsultationMinutes: 10,
    });
  });

  after(async () => {
    await teardownTestServer(ctx);
  });

  it('enforces schema validations and unique indexes on User, Department, and Token', async () => {
    await assert.rejects(
      () => User.create({ name: 'Incomplete' }),
      (err) => err.name === 'ValidationError'
    );

    await assert.rejects(
      () => Department.create({ name: 'No Code' }),
      (err) => err.name === 'ValidationError'
    );

    await User.create({
      name: 'Unique User',
      phone: '9500000001',
      email: 'unique@hospital.test',
      password: 'Password123',
      role: 'patient',
    });

    await assert.rejects(
      () =>
        User.create({
          name: 'Duplicate Email',
          phone: '9500000099',
          email: 'unique@hospital.test',
          password: 'Password123',
          role: 'patient',
        }),
      (err) => err.code === 11000
    );

    await assert.rejects(
      () => Department.create({ name: 'Duplicate Code', code: 'GM' }),
      (err) => err.code === 11000
    );

    const patient = await User.findOne({ phone: '9500000001' });
    const dateKey = getTodayDateKey();

    await Token.create({
      patient: patient._id,
      department: dept._id,
      issuedBy: patient._id,
      tokenNumber: 1,
      displayCode: 'GM-001',
      dateKey,
      status: 'waiting',
    });

    await assert.rejects(
      () =>
        Token.create({
          patient: patient._id,
          department: dept._id,
          issuedBy: patient._id,
          tokenNumber: 2,
          displayCode: 'GM-002',
          dateKey,
          status: 'waiting',
        }),
      (err) => err.code === 11000
    );
  });

  it('handles concurrent DailyCounter.getNextSequence calls without duplicate numbers', async () => {
    const dateKey = getTodayDateKey();
    const results = await Promise.all(
      Array.from({ length: 10 }, () => DailyCounter.getNextSequence(dept._id, dateKey))
    );

    const sorted = [...results].sort((a, b) => a - b);
    assert.deepEqual(sorted, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('assigns unique sequential tokens for 10 simultaneous distinct patient bookings', async () => {
    const patients = await User.create(
      Array.from({ length: 10 }, (_, idx) => ({
        name: `Concurrent Patient ${idx + 1}`,
        phone: `95100000${String(idx).padStart(2, '0')}`,
        password: 'Password123',
        role: 'patient',
      }))
    );

    const responses = await Promise.all(
      patients.map((patient) =>
        request(ctx.app)
          .post('/api/tokens')
          .set('Authorization', `Bearer ${signToken(patient)}`)
          .send({ departmentId: dept._id })
      )
    );

    for (const res of responses) {
      assert.equal(res.status, 201);
    }

    const tokenNumbers = responses.map((r) => r.body.token.tokenNumber).sort((a, b) => a - b);
    assert.deepEqual(tokenNumbers, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('prevents duplicate active tokens under simultaneous same-patient booking requests', async () => {
    const patient = await User.create({
      name: 'Race Patient',
      phone: '9520000001',
      password: 'Password123',
      role: 'patient',
    });
    const jwt = signToken(patient);

    const responses = await Promise.all(
      Array.from({ length: 3 }, () =>
        request(ctx.app)
          .post('/api/tokens')
          .set('Authorization', `Bearer ${jwt}`)
          .send({ departmentId: dept._id })
      )
    );

    const statuses = responses.map((r) => r.status).sort((a, b) => a - b);
    assert.deepEqual(statuses, [201, 409, 409]);

    const activeCount = await Token.countDocuments({
      patient: patient._id,
      department: dept._id,
      status: { $in: ['waiting', 'in_consultation'] },
    });
    assert.equal(activeCount, 1);
  });

  it('prevents two simultaneous doctor call-next requests from claiming the same token', async () => {
    const [pat1, pat2, doc1, doc2] = await User.create([
      { name: 'Queue P1', phone: '9530000001', password: 'Password123', role: 'patient' },
      { name: 'Queue P2', phone: '9530000002', password: 'Password123', role: 'patient' },
      { name: 'Doc 1', phone: '9530000003', password: 'Password123', role: 'doctor', department: dept._id },
      { name: 'Doc 2', phone: '9530000004', password: 'Password123', role: 'doctor', department: dept._id },
    ]);

    await request(ctx.app)
      .post('/api/tokens')
      .set('Authorization', `Bearer ${signToken(pat1)}`)
      .send({ departmentId: dept._id });
    await request(ctx.app)
      .post('/api/tokens')
      .set('Authorization', `Bearer ${signToken(pat2)}`)
      .send({ departmentId: dept._id });

    const [call1, call2] = await Promise.all([
      request(ctx.app)
        .post('/api/queue/call-next')
        .set('Authorization', `Bearer ${signToken(doc1)}`),
      request(ctx.app)
        .post('/api/queue/call-next')
        .set('Authorization', `Bearer ${signToken(doc2)}`),
    ]);

    assert.equal(call1.status, 200);
    assert.equal(call2.status, 200);

    const calledIds = [call1.body.token._id, call2.body.token._id];
    assert.notEqual(calledIds[0], calledIds[1]);

    const calledNumbers = [call1.body.token.tokenNumber, call2.body.token.tokenNumber].sort((a, b) => a - b);
    assert.deepEqual(calledNumbers, [1, 2]);
  });
});
