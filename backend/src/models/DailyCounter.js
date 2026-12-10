import mongoose from 'mongoose';
import { DATE_KEY_REGEX, getTodayDateKey } from '../utils/dateHelper.js';

const dailyCounterSchema = new mongoose.Schema(
  {
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: [true, 'Department is required'],
    },
    dateKey: {
      type: String,
      required: [true, 'Date key is required'],
      match: [DATE_KEY_REGEX, 'dateKey must be in YYYY-MM-DD format'],
    },
    lastSeq: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Sequence cannot be negative'],
    },
  },
  {
    timestamps: true,
  }
);

dailyCounterSchema.index({ department: 1, dateKey: 1 }, { unique: true });

/**
 * Atomically increment and return the next daily token number for a department.
 * Retries if two simultaneous first-of-day upserts trigger a duplicate-key error (11000).
 */
dailyCounterSchema.statics.getNextSequence = async function (
  departmentId,
  dateKey = getTodayDateKey()
) {
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const counter = await this.findOneAndUpdate(
        { department: departmentId, dateKey },
        { $inc: { lastSeq: 1 } },
        { returnDocument: 'after', upsert: true }
      );

      return counter.lastSeq;
    } catch (error) {
      if (error.code === 11000 && attempt < maxAttempts) {
        continue;
      }
      throw error;
    }
  }

  throw new Error('Failed to generate next token sequence');
};

const DailyCounter = mongoose.model('DailyCounter', dailyCounterSchema);

export default DailyCounter;
