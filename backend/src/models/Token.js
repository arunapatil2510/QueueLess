import mongoose from 'mongoose';
import { DATE_KEY_REGEX } from '../utils/dateHelper.js';

const TOKEN_STATUSES = [
  'waiting',
  'in_consultation',
  'completed',
  'skipped',
  'cancelled',
];

const TOKEN_SOURCES = ['online', 'walk_in'];

const tokenSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Patient is required'],
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: [true, 'Department is required'],
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    issuedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Issued-by user is required'],
    },
    source: {
      type: String,
      enum: {
        values: TOKEN_SOURCES,
        message: 'Source must be online or walk_in',
      },
      default: 'online',
      required: true,
    },
    tokenNumber: {
      type: Number,
      required: [true, 'Token number is required'],
      min: [1, 'Token number must be at least 1'],
    },
    displayCode: {
      type: String,
      required: [true, 'Display code is required'],
      uppercase: true,
      trim: true,
    },
    dateKey: {
      type: String,
      required: [true, 'Date key is required'],
      match: [DATE_KEY_REGEX, 'dateKey must be in YYYY-MM-DD format'],
    },
    status: {
      type: String,
      enum: {
        values: TOKEN_STATUSES,
        message: 'Invalid token status',
      },
      default: 'waiting',
      required: true,
    },
    estimatedWaitMinutes: {
      type: Number,
      default: 0,
      min: [0, 'Estimated wait minutes cannot be negative'],
    },
    calledAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate active tokens for the same patient, department, and day
tokenSchema.index(
  { patient: 1, department: 1, dateKey: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ['waiting', 'in_consultation'] },
    },
  }
);

// Ensure token numbers are unique per department per day
tokenSchema.index(
  { department: 1, dateKey: 1, tokenNumber: 1 },
  { unique: true }
);

// Optimize department queue sorting and filtering
tokenSchema.index({ department: 1, dateKey: 1, status: 1, tokenNumber: 1 });

// Optimize patient token lookups
tokenSchema.index({ patient: 1, dateKey: 1, createdAt: -1 });

const Token = mongoose.model('Token', tokenSchema);

export default Token;
