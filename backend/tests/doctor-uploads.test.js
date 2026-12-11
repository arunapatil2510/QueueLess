import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import Department from '../src/models/Department.js';
import User from '../src/models/User.js';
import { signToken } from '../src/utils/jwtHelper.js';
import {
  cleanTestCollections,
  cleanupUploadedFiles,
  setupTestServer,
  teardownTestServer,
} from './helpers/testSetup.js';

const TINY_JPEG_BUFFER = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
  0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0xff, 0xd9,
]);

describe('Doctor Profile & Image Upload API Tests', () => {
  let ctx;
  let dept;
  let adminToken;
  let uploadedPaths = [];

  before(async () => {
    ctx = await setupTestServer();
  });

  beforeEach(async () => {
    await cleanTestCollections();
    uploadedPaths = [];
    dept = await Department.create({
      name: 'Orthopaedics',
      code: 'OR',
      avgConsultationMinutes: 15,
    });
    const admin = await User.create({
      name: 'Admin User',
      phone: '9600000001',
      password: 'Password123',
      role: 'admin',
    });
    adminToken = signToken(admin);
  });

  after(async () => {
    cleanupUploadedFiles(uploadedPaths);
    await teardownTestServer(ctx);
  });

  it('creates a doctor with profile photo, updates profile, and lists only active doctors publicly without PII', async () => {
    const createRes = await request(ctx.app)
      .post('/api/admin/staff')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('name', 'Dr. Ananya Sharma')
      .field('phone', '9600000002')
      .field('email', 'ananya@hospital.test')
      .field('password', 'DoctorPass123')
      .field('role', 'doctor')
      .field('departmentId', dept._id.toString())
      .field('specialization', 'Orthopaedic Surgeon')
      .field('qualification', 'MBBS, MS (Ortho)')
      .field('experienceYears', '9')
      .field('bio', 'Joint and spine specialist.')
      .field('availability', 'Mon - Fri, 9:00 AM - 2:00 PM')
      .attach('profileImage', TINY_JPEG_BUFFER, {
        filename: 'doctor-ananya.jpg',
        contentType: 'image/jpeg',
      });

    assert.equal(createRes.status, 201);
    assert.ok(createRes.body.staff.profileImage.startsWith('/uploads/doctors/'));
    uploadedPaths.push(createRes.body.staff.profileImage);

    // Verify uploaded image is served via static /uploads
    const imgRes = await request(ctx.app).get(createRes.body.staff.profileImage);
    assert.equal(imgRes.status, 200);

    // Update doctor profile
    const doctorId = createRes.body.staff._id;
    const updateRes = await request(ctx.app)
      .put(`/api/admin/staff/${doctorId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .field('experienceYears', '10')
      .field('qualification', 'MBBS, MS, Fellowship')
      .attach('profileImage', TINY_JPEG_BUFFER, {
        filename: 'doctor-ananya-v2.jpg',
        contentType: 'image/jpeg',
      });

    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.staff.experienceYears, 10);
    assert.equal(updateRes.body.staff.qualification, 'MBBS, MS, Fellowship');
    uploadedPaths.push(updateRes.body.staff.profileImage);

    // Create an inactive doctor that must not appear in GET /api/doctors
    await User.create({
      name: 'Dr. Inactive',
      phone: '9600000003',
      password: 'DoctorPass123',
      role: 'doctor',
      department: dept._id,
      specialization: 'General',
      qualification: 'MBBS',
      experienceYears: 4,
      profileImage: '/uploads/doctors/inactive.jpg',
      isActive: false,
    });

    const publicRes = await request(ctx.app).get('/api/doctors');
    assert.equal(publicRes.status, 200);
    assert.equal(publicRes.body.count, 1);
    assert.equal(publicRes.body.doctors[0].name, 'Dr. Ananya Sharma');
    assert.equal(publicRes.body.doctors[0].experienceYears, 10);
    assert.equal(publicRes.body.doctors[0].phone, undefined);
    assert.equal(publicRes.body.doctors[0].email, undefined);
    assert.equal(publicRes.body.doctors[0].password, undefined);

    cleanupUploadedFiles(uploadedPaths);
    uploadedPaths = [];
  });

  it('rejects invalid MIME types and files larger than 3 MB', async () => {
    const badMimeRes = await request(ctx.app)
      .post('/api/admin/staff')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('name', 'Dr. Bad Mime')
      .field('phone', '9600000004')
      .field('password', 'DoctorPass123')
      .field('role', 'doctor')
      .field('departmentId', dept._id.toString())
      .field('specialization', 'Ortho')
      .field('qualification', 'MBBS')
      .field('experienceYears', '5')
      .attach('profileImage', Buffer.from('not-an-image'), {
        filename: 'payload.txt',
        contentType: 'text/plain',
      });

    assert.equal(badMimeRes.status, 400);

    const oversizedBuffer = Buffer.alloc(3 * 1024 * 1024 + 1024, 0xff);
    const bigFileRes = await request(ctx.app)
      .post('/api/admin/staff')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('name', 'Dr. Big Photo')
      .field('phone', '9600000005')
      .field('password', 'DoctorPass123')
      .field('role', 'doctor')
      .field('departmentId', dept._id.toString())
      .field('specialization', 'Ortho')
      .field('qualification', 'MBBS')
      .field('experienceYears', '5')
      .attach('profileImage', oversizedBuffer, {
        filename: 'huge.jpg',
        contentType: 'image/jpeg',
      });

    assert.equal(bigFileRes.status, 400);
  });
});
