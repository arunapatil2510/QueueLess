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
  const adminPassword = process.env.BOOTSTRAP_ADMIN_PASSWORD;

  if (adminName && adminPhone && adminPassword) {
    const existingAdmin = await User.countDocuments({ role: 'admin' });
    if (existingAdmin === 0) {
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
  }
}

async function startServer() {
  const connected = await connectDB();
  if (connected) {
    await ensureProductionBootstrap().catch((err) => {
      console.error(`Bootstrap check error: ${err.message}`);
    });
  }

  httpServer.listen(PORT, () => {
    console.log(`QueueLess backend server running on http://localhost:${PORT}`);
  });
}

startServer();
