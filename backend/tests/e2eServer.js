import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { createAppServer } from '../src/app.js';
import Department from '../src/models/Department.js';
import User from '../src/models/User.js';
import Token from '../src/models/Token.js';
import DailyCounter from '../src/models/DailyCounter.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const E2E_DB_NAME = 'queueless_e2e';
const E2E_MONGO_URI = `mongodb://127.0.0.1:27017/${E2E_DB_NAME}`;
const E2E_PORT = Number(process.env.E2E_PORT || 5055);

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'queueless_e2e_secret_key_for_testing_only';
}
process.env.CLIENT_URL = 'http://127.0.0.1:5179';

async function startE2EServer() {
  await mongoose.connect(E2E_MONGO_URI);
  if (mongoose.connection.name !== E2E_DB_NAME) {
    throw new Error(`Refusing E2E startup on unexpected DB: ${mongoose.connection.name}`);
  }

  await Promise.all([
    User.deleteMany({}),
    Department.deleteMany({}),
    Token.deleteMany({}),
    DailyCounter.deleteMany({}),
  ]);

  await Promise.all([
    User.createIndexes(),
    Department.createIndexes(),
    Token.createIndexes(),
    DailyCounter.createIndexes(),
  ]);

  const [gmDept] = await Department.create([
    {
      name: 'General Medicine',
      code: 'GM',
      description: 'Primary outpatient care',
      avgConsultationMinutes: 10,
      isActive: true,
      isQueuePaused: false,
    },
    {
      name: 'Dermatology',
      code: 'DE',
      description: 'Skin & allergy care',
      avgConsultationMinutes: 12,
      isActive: true,
      isQueuePaused: false,
    },
  ]);

  await User.create([
    {
      name: 'E2E Admin',
      phone: '9990000001',
      email: 'e2e.admin@queueless.test',
      password: 'Password123',
      role: 'admin',
    },
    {
      name: 'E2E Receptionist',
      phone: '9990000002',
      email: 'e2e.recep@queueless.test',
      password: 'Password123',
      role: 'receptionist',
      department: gmDept._id,
    },
    {
      name: 'E2E Doctor',
      phone: '9990000003',
      email: 'e2e.doctor@queueless.test',
      password: 'Password123',
      role: 'doctor',
      department: gmDept._id,
      specialization: 'General Physician',
      qualification: 'MBBS, MD',
      experienceYears: 8,
    },
  ]);

  const { httpServer } = createAppServer({ clientOrigin: 'http://127.0.0.1:5179' });
  await new Promise((resolve) => {
    httpServer.listen(E2E_PORT, '127.0.0.1', resolve);
  });
  console.log(`E2E backend ready on http://127.0.0.1:${E2E_PORT} (${mongoose.connection.name})`);

  const shutdown = async () => {
    await new Promise((resolve) => httpServer.close(resolve));
    await mongoose.disconnect();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startE2EServer().catch((err) => {
  console.error('E2E backend failed:', err);
  process.exit(1);
});
