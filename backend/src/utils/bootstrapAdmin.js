import dotenv from 'dotenv';
import mongoose from 'mongoose';
import path from 'path';
import readline from 'readline';
import { fileURLToPath } from 'url';
import User from '../models/User.js';

dotenv.config({
  path: fileURLToPath(new URL('../../.env', import.meta.url)),
});

/**
 * Prompt for a line of input in the terminal.
 * When `masked` is true, typed characters are hidden from terminal output.
 */
function promptInput(question, { masked = false } = {}) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });

    if (masked && process.stdin.isTTY) {
      const originalWrite = rl._writeToOutput;
      rl._writeToOutput = function writeMasked(stringToWrite) {
        if (rl.stdoutMuted) {
          return;
        }
        originalWrite.call(rl, stringToWrite);
      };
      process.stdout.write(question);
      rl.stdoutMuted = true;
      rl.question('', (answer) => {
        rl.stdoutMuted = false;
        process.stdout.write('\n');
        rl.close();
        resolve(answer);
      });
      return;
    }

    rl.question(question, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

async function resolveAdminInputs() {
  const envName = process.env.ADMIN_NAME?.trim();
  const envPhone = process.env.ADMIN_PHONE?.trim();
  const envEmail = process.env.ADMIN_EMAIL?.trim();
  const envPassword = process.env.ADMIN_PASSWORD;

  if (envName && envPhone && envEmail && envPassword) {
    return {
      name: envName,
      phone: envPhone,
      email: envEmail.toLowerCase(),
      password: envPassword,
    };
  }

  console.log('Enter initial Hospital Administrator details:');
  const name = (envName || (await promptInput('Full Name: '))).trim();
  const phone = (
    envPhone || (await promptInput('Phone (10-15 digits): '))
  ).trim();
  const email = (envEmail || (await promptInput('Email Address: ')))
    .trim()
    .toLowerCase();
  const password =
    envPassword ||
    (await promptInput('Password (min 6 characters): ', { masked: true }));

  return { name, phone, email, password };
}

export async function bootstrapInitialAdmin(inputs) {
  const existingAdmin = await User.findOne({ role: 'admin' }).select('_id email');
  if (existingAdmin) {
    return {
      created: false,
      reason: 'ADMIN_EXISTS',
      message: 'An admin account already exists. Bootstrap skipped.',
    };
  }

  const { name, phone, email, password } = inputs;

  if (!name || !phone || !email || !password) {
    throw new Error('Name, phone, email, and password are all required');
  }

  if (String(password).length < 6) {
    throw new Error('Password must be at least 6 characters');
  }

  const duplicateUser = await User.findOne({
    $or: [{ phone }, { email }],
  }).select('_id phone email');

  if (duplicateUser) {
    throw new Error(
      'An account with this phone number or email address already exists'
    );
  }

  const admin = await User.create({
    name,
    phone,
    email,
    password,
    role: 'admin',
    isWalkIn: false,
    isActive: true,
  });

  return {
    created: true,
    admin: {
      _id: admin._id,
      name: admin.name,
      email: admin.email,
      phone: admin.phone,
      role: admin.role,
    },
  };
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

  (async () => {
    try {
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });

      const existingAdmin = await User.findOne({ role: 'admin' }).select('_id');
      if (existingAdmin) {
        console.log('Bootstrap aborted: an admin account already exists.');
        return;
      }

      const inputs = await resolveAdminInputs();
      const result = await bootstrapInitialAdmin(inputs);

      if (!result.created) {
        console.log(result.message);
        return;
      }

      console.log('Initial admin account created successfully:', result.admin);
    } catch (error) {
      console.error('Admin bootstrap failed:', error.message);
      process.exitCode = 1;
    } finally {
      await mongoose.disconnect().catch(() => {});
    }
  })();
}
