import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { connectDB } from './config/db.js';
import { createAppServer } from './app.js';
import Department from './models/Department.js';
import User from './models/User.js';
import { seedDefaultDepartments } from './utils/seedDepartments.js';

dotenv.config({
  path: fileURLToPath(new URL('../.env', import.meta.url)),
});

const PORT = process.env.PORT || 5000;
const { httpServer } = createAppServer();

async function ensureProductionBootstrap() {
  const deptCount = await Department.countDocuments();
  if (deptCount === 0) {
    const { createdCount } = await seedDefaultDepartments();
    if (createdCount > 0) {
      console.log(`Seeded ${createdCount} default hospital departments`);
    }
  }

  const adminName = process.env.BOOTSTRAP_ADMIN_NAME?.trim();
  const adminPhone = process.env.BOOTSTRAP_ADMIN_PHONE?.trim();
  const adminEmail = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim();
  const adminPassword = process.env.BOOTSTRAP_ADMIN_PASSWORD?.trim();

  const hasName = Boolean(adminName);
  const hasPhone = Boolean(adminPhone);
  const hasEmail = Boolean(adminEmail);
  const hasPassword = Boolean(adminPassword);
  const existingAdmin = await User.countDocuments({ role: 'admin' });

  console.log(
    `Bootstrap check invoked: dbConnected=true hasName=${hasName} hasPhone=${hasPhone} hasEmail=${hasEmail} hasPassword=${hasPassword} existingAdminCount=${existingAdmin}`
  );

  if (!hasName || !hasPhone || !hasPassword) {
    console.log('Bootstrap skipped: missing required BOOTSTRAP_ADMIN_* env vars');
    return;
  }

  if (existingAdmin > 0) {
    console.log('Bootstrap skipped: admin account already exists');
    return;
  }

  await User.create({
    name: adminName,
    phone: adminPhone,
    email: adminEmail || undefined,
    password: adminPassword,
    role: 'admin',
    isActive: true,
  });
  console.log('Initial admin account bootstrapped');
}

async function startServer() {
  const connected = await connectDB();
  if (connected) {
    await ensureProductionBootstrap().catch((err) => {
      console.error(`Bootstrap check error: ${err.message}`);
    });
  } else {
    console.log('Bootstrap skipped: dbConnected=false');
  }

  httpServer.listen(PORT, () => {
    console.log(`QueueLess backend server running on http://localhost:${PORT}`);
  });
}

startServer();
