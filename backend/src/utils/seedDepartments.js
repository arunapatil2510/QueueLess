import dotenv from 'dotenv';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import Department from '../models/Department.js';

dotenv.config({
  path: fileURLToPath(new URL('../../.env', import.meta.url)),
});

export const DEFAULT_DEPARTMENTS = [
  {
    name: 'General Medicine',
    code: 'GM',
    description:
      'Primary adult consultations, routine health checkups, fever management, and chronic care follow-ups.',
    avgConsultationMinutes: 10,
  },
  {
    name: 'Dermatology',
    code: 'DE',
    description:
      'Clinical skin, hair, and nail diagnostics along with specialized outpatient dermatological care.',
    avgConsultationMinutes: 12,
  },
  {
    name: 'Orthopaedics',
    code: 'OR',
    description:
      'Bone, joint, spine, and sports injury evaluations with dedicated outpatient consultation queues.',
    avgConsultationMinutes: 15,
  },
  {
    name: 'Paediatrics',
    code: 'PA',
    description:
      'Dedicated child and infant care, growth checkups, and immunization consultations for families.',
    avgConsultationMinutes: 12,
  },
  {
    name: 'Dental',
    code: 'DN',
    description:
      'Preventive oral checkups, dental hygiene procedures, and outpatient dental consultations.',
    avgConsultationMinutes: 15,
  },
];

/**
 * Safely seed the five default hospital departments without creating duplicates
 * or overwriting existing department settings.
 */
export async function seedDefaultDepartments() {
  let createdCount = 0;
  let skippedCount = 0;

  for (const dept of DEFAULT_DEPARTMENTS) {
    const existing = await Department.findOne({
      $or: [{ code: dept.code }, { name: dept.name }],
    });

    if (existing) {
      skippedCount += 1;
      continue;
    }

    await Department.create(dept);
    createdCount += 1;
  }

  return { createdCount, skippedCount };
}

const isDirectExecution =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  const mongoUri = process.env.MONGO_URI?.trim();

  if (!mongoUri) {
    console.error('MONGO_URI is not set in backend/.env');
    process.exit(1);
  }

  mongoose
    .connect(mongoUri, { serverSelectionTimeoutMS: 5000 })
    .then(async () => {
      const result = await seedDefaultDepartments();
      console.log(
        `Department seed complete: ${result.createdCount} created, ${result.skippedCount} skipped.`
      );
      await mongoose.disconnect();
    })
    .catch(async (error) => {
      console.error('Department seed failed:', error.message);
      await mongoose.disconnect().catch(() => {});
      process.exit(1);
    });
}
