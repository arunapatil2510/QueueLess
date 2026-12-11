import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { io as createClient } from 'socket.io-client';
import Department from '../src/models/Department.js';
import User from '../src/models/User.js';
import { signToken } from '../src/utils/jwtHelper.js';
import {
  cleanTestCollections,
  setupTestServer,
  teardownTestServer,
} from './helpers/testSetup.js';

function connectSocket(baseUrl, token) {
  return new Promise((resolve, reject) => {
    const socket = createClient(baseUrl, {
      auth: token ? { token } : undefined,
      transports: ['websocket'],
      reconnection: false,
      timeout: 3000,
    });

    socket.once('connect', () => resolve(socket));
    socket.once('connect_error', (err) => {
      socket.disconnect();
      reject(err);
    });
  });
}

function emitWithAck(socket, event, payload) {
  return new Promise((resolve) => {
    socket.emit(event, payload, (res) => resolve(res));
  });
}

function waitForEvent(socket, event, predicate = () => true, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, onEvent);
      reject(new Error(`Timed out waiting for socket event "${event}"`));
    }, timeoutMs);

    function onEvent(data) {
      if (predicate(data)) {
        clearTimeout(timer);
        socket.off(event, onEvent);
        resolve(data);
      }
    }

    socket.on(event, onEvent);
  });
}

describe('Socket.IO Real-Time & Security Tests', () => {
  let ctx;
  let deptA;
  let deptB;
  let pat1;
  let pat2;
  let docA;
  let docB;
  let recepA;
  let pat1Token;
  let pat2Token;
  let docAToken;
  let docBToken;
  let recepAToken;

  before(async () => {
    ctx = await setupTestServer();
  });

  beforeEach(async () => {
    await cleanTestCollections();
    [deptA, deptB] = await Department.create([
      { name: 'General Medicine', code: 'GM', avgConsultationMinutes: 10 },
      { name: 'Dermatology', code: 'DE', avgConsultationMinutes: 12 },
    ]);

    [pat1, pat2, docA, docB, recepA] = await User.create([
      { name: 'Socket Pat 1', phone: '9800000001', password: 'Password123', role: 'patient' },
      { name: 'Socket Pat 2', phone: '9800000002', password: 'Password123', role: 'patient' },
      { name: 'Socket Doc A', phone: '9800000003', password: 'Password123', role: 'doctor', department: deptA._id },
      { name: 'Socket Doc B', phone: '9800000004', password: 'Password123', role: 'doctor', department: deptB._id },
      { name: 'Socket Recep A', phone: '9800000005', password: 'Password123', role: 'receptionist', department: deptA._id },
    ]);

    pat1Token = signToken(pat1);
    pat2Token = signToken(pat2);
    docAToken = signToken(docA);
    docBToken = signToken(docB);
    recepAToken = signToken(recepA);
  });

  after(async () => {
    await teardownTestServer(ctx);
  });

  it('rejects missing, invalid, and expired JWTs during socket handshake', async () => {
    await assert.rejects(() => connectSocket(ctx.baseUrl, null), /missing authentication token/i);
    await assert.rejects(() => connectSocket(ctx.baseUrl, 'not.a.valid.jwt'), /invalid token/i);

    const expiredJwt = jwt.sign(
      { id: pat1._id.toString(), role: pat1.role },
      process.env.JWT_SECRET,
      { expiresIn: -10 }
    );
    await assert.rejects(() => connectSocket(ctx.baseUrl, expiredJwt), /token expired/i);
  });

  it('enforces department room authorization for doctors and patients', async () => {
    const docBSocket = await connectSocket(ctx.baseUrl, docBToken);
    const pat1Socket = await connectSocket(ctx.baseUrl, pat1Token);

    try {
      const docUnauthorized = await emitWithAck(docBSocket, 'department:subscribe', {
        departmentId: deptA._id.toString(),
      });
      assert.equal(docUnauthorized.success, false);

      // Patient without an active token in deptA cannot subscribe to deptA room
      const patUnauthorized = await emitWithAck(pat1Socket, 'department:subscribe', {
        departmentId: deptA._id.toString(),
      });
      assert.equal(patUnauthorized.success, false);

      // Once patient books an active token in deptA, subscription succeeds
      const bookRes = await request(ctx.app)
        .post('/api/tokens')
        .set('Authorization', `Bearer ${pat1Token}`)
        .send({ departmentId: deptA._id });
      assert.equal(bookRes.status, 201);

      const patAuthorized = await emitWithAck(pat1Socket, 'department:subscribe', {
        departmentId: deptA._id.toString(),
      });
      assert.equal(patAuthorized.success, true);
    } finally {
      docBSocket.disconnect();
      pat1Socket.disconnect();
    }
  });

  it('emits sanitized queue:updated events for online, walk-in, call, complete, skip, cancel, pause, and resume', async () => {
    const docASocket = await connectSocket(ctx.baseUrl, docAToken);
    const pat1Socket = await connectSocket(ctx.baseUrl, pat1Token);

    try {
      // 1. Online token created
      const onlineEventP = waitForEvent(
        docASocket,
        'queue:updated',
        (d) => d.eventType === 'token:created_online'
      );
      const patOnlineRes = await request(ctx.app)
        .post('/api/tokens')
        .set('Authorization', `Bearer ${pat1Token}`)
        .send({ departmentId: deptA._id });
      assert.equal(patOnlineRes.status, 201);
      const onlineEvent = await onlineEventP;
      assert.equal(onlineEvent.departmentId, deptA._id.toString());
      assert.equal(onlineEvent.token?.phone, undefined);
      assert.equal(onlineEvent.token?.email, undefined);

      // Subscribe pat1 to deptA updates now that they have an active token
      const subAck = await emitWithAck(pat1Socket, 'department:subscribe', {
        departmentId: deptA._id.toString(),
      });
      assert.equal(subAck.success, true);

      // 2. Walk-in token created
      const walkInEventP = waitForEvent(
        docASocket,
        'queue:updated',
        (d) => d.eventType === 'token:created_walk_in'
      );
      const walkInRes = await request(ctx.app)
        .post('/api/tokens/walk-in')
        .set('Authorization', `Bearer ${recepAToken}`)
        .send({ name: 'Walk-in Guest', phone: '9800000099', departmentId: deptA._id });
      assert.equal(walkInRes.status, 201);
      await walkInEventP;

      // 3. Call next patient (GM-001) -> patient socket receives token:called
      const calledEventP = waitForEvent(
        pat1Socket,
        'queue:updated',
        (d) => d.eventType === 'token:called'
      );
      const callRes1 = await request(ctx.app)
        .post('/api/queue/call-next')
        .set('Authorization', `Bearer ${docAToken}`);
      assert.equal(callRes1.status, 200);
      await calledEventP;

      // 4. Complete GM-001
      const completedEventP = waitForEvent(
        docASocket,
        'queue:updated',
        (d) => d.eventType === 'token:completed'
      );
      const completeRes = await request(ctx.app)
        .patch(`/api/queue/tokens/${patOnlineRes.body.token._id}/complete`)
        .set('Authorization', `Bearer ${docAToken}`);
      assert.equal(completeRes.status, 200);
      await completedEventP;

      // 5. Call GM-002 and skip it
      await request(ctx.app)
        .post('/api/queue/call-next')
        .set('Authorization', `Bearer ${docAToken}`);
      const skippedEventP = waitForEvent(
        docASocket,
        'queue:updated',
        (d) => d.eventType === 'token:skipped'
      );
      const skipRes = await request(ctx.app)
        .patch(`/api/queue/tokens/${walkInRes.body.token._id}/skip`)
        .set('Authorization', `Bearer ${docAToken}`);
      assert.equal(skipRes.status, 200);
      await skippedEventP;

      // 6. Online pat2 books and cancels -> token:cancelled
      const pat2BookRes = await request(ctx.app)
        .post('/api/tokens')
        .set('Authorization', `Bearer ${pat2Token}`)
        .send({ departmentId: deptA._id });
      assert.equal(pat2BookRes.status, 201);

      const cancelledEventP = waitForEvent(
        docASocket,
        'queue:updated',
        (d) => d.eventType === 'token:cancelled'
      );
      const cancelRes = await request(ctx.app)
        .patch(`/api/tokens/${pat2BookRes.body.token._id}/cancel`)
        .set('Authorization', `Bearer ${pat2Token}`);
      assert.equal(cancelRes.status, 200);
      await cancelledEventP;

      // 7. Pause and resume queue
      const pausedEventP = waitForEvent(
        docASocket,
        'queue:updated',
        (d) => d.eventType === 'queue:paused'
      );
      const pauseRes = await request(ctx.app)
        .patch('/api/queue/pause')
        .set('Authorization', `Bearer ${docAToken}`);
      assert.equal(pauseRes.status, 200);
      await pausedEventP;

      const resumedEventP = waitForEvent(
        docASocket,
        'queue:updated',
        (d) => d.eventType === 'queue:resumed'
      );
      const resumeRes = await request(ctx.app)
        .patch('/api/queue/resume')
        .set('Authorization', `Bearer ${docAToken}`);
      assert.equal(resumeRes.status, 200);
      await resumedEventP;
    } finally {
      docASocket.disconnect();
      pat1Socket.disconnect();
    }
  });

  it('supports clean socket reconnection and continues receiving live events', async () => {
    const firstSocket = await connectSocket(ctx.baseUrl, docAToken);
    firstSocket.disconnect();

    const reconnectedSocket = await connectSocket(ctx.baseUrl, docAToken);
    try {
      const eventP = waitForEvent(
        reconnectedSocket,
        'queue:updated',
        (d) => d.eventType === 'token:created_online'
      );

      const res = await request(ctx.app)
        .post('/api/tokens')
        .set('Authorization', `Bearer ${pat1Token}`)
        .send({ departmentId: deptA._id });
      assert.equal(res.status, 201);

      const evt = await eventP;
      assert.equal(evt.eventType, 'token:created_online');
    } finally {
      reconnectedSocket.disconnect();
    }
  });
});
