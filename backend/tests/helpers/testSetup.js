import fs from 'fs';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import { createAppServer } from '../../src/app.js';
import DailyCounter from '../../src/models/DailyCounter.js';
import Department from '../../src/models/Department.js';
import Token from '../../src/models/Token.js';
import User from '../../src/models/User.js';

export const TEST_DB_NAME = 'queueless_test';
export const TEST_MONGO_URI = `mongodb://127.0.0.1:27017/${TEST_DB_NAME}`;

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'queueless_test_only_secret_key_do_not_use_in_prod';
process.env.JWT_EXPIRES_IN = '1h';
process.env.CLIENT_URL = 'http://localhost:5173';

export function assertTestDatabase() {
  if (mongoose.connection.readyState !== 1) {
    throw new Error('Test database is not connected');
  }
  if (mongoose.connection.name !== TEST_DB_NAME) {
    throw new Error(
      `SAFETY ABORT: Expected database "${TEST_DB_NAME}", got "${mongoose.connection.name}"`
    );
  }
}

export async function setupTestServer() {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(TEST_MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
      family: 4,
    });
  }

  assertTestDatabase();

  await Promise.all([
    User.createIndexes(),
    Department.createIndexes(),
    DailyCounter.createIndexes(),
    Token.createIndexes(),
  ]);

  const { app, httpServer, io } = createAppServer();

  await new Promise((resolve) => {
    httpServer.listen(0, '127.0.0.1', resolve);
  });

  const address = httpServer.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  return { app, httpServer, io, baseUrl };
}

export async function cleanTestCollections() {
  assertTestDatabase();
  await Promise.all([
    Token.deleteMany({}),
    DailyCounter.deleteMany({}),
    Department.deleteMany({}),
    User.deleteMany({}),
  ]);
}

export function cleanupUploadedFiles(relativePaths = []) {
  const backendRoot = fileURLToPath(new URL('../../', import.meta.url));
  for (const relPath of relativePaths) {
    if (!relPath || !relPath.startsWith('/uploads/')) continue;
    const absPath = path.resolve(backendRoot, `.${relPath}`);
    if (fs.existsSync(absPath)) {
      fs.unlinkSync(absPath);
    }
  }
}

export async function teardownTestServer({ httpServer, io } = {}) {
  if (mongoose.connection.readyState === 1) {
    await cleanTestCollections();
    await mongoose.disconnect();
  }

  if (io) {
    await new Promise((resolve) => io.close(resolve));
  } else if (httpServer && httpServer.listening) {
    await new Promise((resolve) => httpServer.close(resolve));
  }
}
