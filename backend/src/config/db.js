import mongoose from 'mongoose';

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

const MONGO_CONNECT_OPTIONS = {
  serverSelectionTimeoutMS: 10000,
  family: 4, // Use IPv4 consistently so Atlas IP whitelist matches reliably
};

let listenersRegistered = false;

function registerConnectionListeners() {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected');
  });

  mongoose.connection.on('reconnected', () => {
    console.log('MongoDB reconnected');
  });

  mongoose.connection.on('error', (err) => {
    console.error(`MongoDB runtime error: ${err.message}`);
  });
}

/**
 * Connect to MongoDB Atlas using the MONGO_URI environment variable.
 * Retries transient connection errors up to 2 times and keeps the process alive
 * so /api/health can still report DB status.
 */
export async function connectDB(maxRetries = 2) {
  const mongoUri = process.env.MONGO_URI?.trim();

  if (!mongoUri) {
    console.warn(
      'MongoDB connection skipped: MONGO_URI is not set in backend/.env'
    );
    return false;
  }

  registerConnectionListeners();

  for (let attempt = 1; attempt <= maxRetries + 1; attempt += 1) {
    try {
      const conn = await mongoose.connect(mongoUri, MONGO_CONNECT_OPTIONS);
      console.log(`MongoDB connected: ${conn.connection.host}`);
      return true;
    } catch (error) {
      console.error(
        `MongoDB connection attempt ${attempt} failed: ${error.message}`
      );
      if (attempt <= maxRetries) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    }
  }

  return false;
}

/**
 * Return a readable snapshot of the current Mongoose connection state.
 */
export function getDatabaseStatus() {
  const readyState = mongoose.connection.readyState;

  return {
    status: READY_STATE_LABELS[readyState] || 'unknown',
    readyState,
    name: mongoose.connection.name || null,
    host: mongoose.connection.host || null,
  };
}
