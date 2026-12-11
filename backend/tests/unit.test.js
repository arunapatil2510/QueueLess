import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { DATE_KEY_REGEX, getTodayDateKey } from '../src/utils/dateHelper.js';
import { signToken, verifyToken } from '../src/utils/jwtHelper.js';
import {
  calculateTokenQueueMetrics,
  formatDisplayCode,
} from '../src/services/queueService.js';
import Department from '../src/models/Department.js';
import Token from '../src/models/Token.js';
import User from '../src/models/User.js';
import {
  cleanTestCollections,
  setupTestServer,
  teardownTestServer,
} from './helpers/testSetup.js';

describe('Unit Tests – Utilities & Queue Calculations', () => {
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

  it('generates YYYY-MM-DD dateKey in Asia/Kolkata timezone', () => {
    // 2026-06-15T20:00:00Z is 2026-06-16 01:30 IST (next calendar day in Asia/Kolkata)
    const utcLateNight = new Date('2026-06-15T20:00:00.000Z');
    const key = getTodayDateKey(utcLateNight);
    assert.match(key, DATE_KEY_REGEX);
    assert.equal(key, '2026-06-16');
  });

  it('formats display token codes with 3-digit zero padding', () => {
    assert.equal(formatDisplayCode('GM', 1), 'GM-001');
    assert.equal(formatDisplayCode('DE', 14), 'DE-014');
    assert.equal(formatDisplayCode('OR', 120), 'OR-120');
  });

  it('signs and verifies JWT payloads with user id and role', () => {
    const fakeUser = {
      _id: new mongoose.Types.ObjectId(),
      role: 'doctor',
    };
    const token = signToken(fakeUser);
    const decoded = verifyToken(token);

    assert.equal(decoded.id, fakeUser._id.toString());
    assert.equal(decoded.role, 'doctor');
  });

  it('calculates queuePosition, patientsAhead, and estimatedWaitMinutes accurately', async () => {
    const dept = await Department.create({
      name: 'Unit Test Medicine',
      code: 'UM',
      avgConsultationMinutes: 12,
    });
    const [p1, p2, p3] = await User.create([
      { name: 'Unit Pat 1', phone: '9000000001', password: 'password123', role: 'patient' },
      { name: 'Unit Pat 2', phone: '9000000002', password: 'password123', role: 'patient' },
      { name: 'Unit Pat 3', phone: '9000000003', password: 'password123', role: 'patient' },
    ]);
    const dateKey = getTodayDateKey();

    const [t1, t2, t3] = await Token.create([
      {
        patient: p1._id,
        department: dept._id,
        issuedBy: p1._id,
        tokenNumber: 1,
        displayCode: 'UM-001',
        dateKey,
        status: 'in_consultation',
      },
      {
        patient: p2._id,
        department: dept._id,
        issuedBy: p2._id,
        tokenNumber: 2,
        displayCode: 'UM-002',
        dateKey,
        status: 'waiting',
      },
      {
        patient: p3._id,
        department: dept._id,
        issuedBy: p3._id,
        tokenNumber: 3,
        displayCode: 'UM-003',
        dateKey,
        status: 'waiting',
      },
    ]);

    const m1 = await calculateTokenQueueMetrics(t1, dept);
    assert.equal(m1.queuePosition, 0);
    assert.equal(m1.patientsAhead, 0);
    assert.equal(m1.estimatedWaitMinutes, 0);
    assert.equal(m1.nowServing, 'UM-001');

    const m2 = await calculateTokenQueueMetrics(t2, dept);
    assert.equal(m2.queuePosition, 1);
    assert.equal(m2.patientsAhead, 1);
    assert.equal(m2.estimatedWaitMinutes, 12);
    assert.equal(m2.nowServing, 'UM-001');

    const m3 = await calculateTokenQueueMetrics(t3, dept);
    assert.equal(m3.queuePosition, 2);
    assert.equal(m3.patientsAhead, 2);
    assert.equal(m3.estimatedWaitMinutes, 24);
  });
});
