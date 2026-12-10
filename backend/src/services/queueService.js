import mongoose from 'mongoose';
import DailyCounter from '../models/DailyCounter.js';
import Department from '../models/Department.js';
import Token from '../models/Token.js';
import { getTodayDateKey } from '../utils/dateHelper.js';

export function formatDisplayCode(deptCode, tokenNumber) {
  return `${deptCode}-${String(tokenNumber).padStart(3, '0')}`;
}

export function createHttpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

/**
 * Calculate live queue position, patients ahead, and dynamic estimated wait time
 * for a single token based on current waiting and in-consultation tokens.
 */
export async function calculateTokenQueueMetrics(token, department) {
  const deptId = department?._id || token.department?._id || token.department;
  const avgMins = department?.avgConsultationMinutes ?? 10;

  const currentInConsultation = await Token.findOne({
    department: deptId,
    dateKey: token.dateKey,
    status: 'in_consultation',
  })
    .select('displayCode tokenNumber')
    .lean();

  if (token.status === 'in_consultation') {
    return {
      queuePosition: 0,
      patientsAhead: 0,
      estimatedWaitMinutes: 0,
      nowServing: token.displayCode,
    };
  }

  if (token.status !== 'waiting') {
    return {
      queuePosition: null,
      patientsAhead: 0,
      estimatedWaitMinutes: 0,
      nowServing: currentInConsultation?.displayCode || null,
    };
  }

  const [waitingAhead, inConsultationCount] = await Promise.all([
    Token.countDocuments({
      department: deptId,
      dateKey: token.dateKey,
      status: 'waiting',
      tokenNumber: { $lt: token.tokenNumber },
    }),
    Token.countDocuments({
      department: deptId,
      dateKey: token.dateKey,
      status: 'in_consultation',
    }),
  ]);

  const patientsAhead = waitingAhead + inConsultationCount;

  return {
    queuePosition: waitingAhead + 1,
    patientsAhead,
    estimatedWaitMinutes: patientsAhead * avgMins,
    nowServing: currentInConsultation?.displayCode || null,
  };
}

/**
 * Issue a new daily token for a patient in an active, unpaused department.
 * Uses DailyCounter atomic increments and relies on Token's partial unique index
 * to prevent duplicate active tokens even under simultaneous requests.
 */
export async function issueTokenForPatient({
  patientId,
  departmentId,
  issuedById,
  source,
}) {
  if (!mongoose.Types.ObjectId.isValid(departmentId)) {
    throw createHttpError('Invalid department ID', 400);
  }

  const department = await Department.findById(departmentId);
  if (!department) {
    throw createHttpError('Department not found', 404);
  }

  if (!department.isActive) {
    throw createHttpError(
      'Cannot generate token: department is currently inactive',
      400
    );
  }

  if (department.isQueuePaused) {
    throw createHttpError(
      'Cannot generate token: department queue is currently paused',
      409
    );
  }

  const dateKey = getTodayDateKey();

  const existingActive = await Token.findOne({
    patient: patientId,
    department: department._id,
    dateKey,
    status: { $in: ['waiting', 'in_consultation'] },
  });

  if (existingActive) {
    throw createHttpError(
      `Patient already has an active token (${existingActive.displayCode}) in ${department.name} today`,
      409
    );
  }

  const [waitingCount, inConsultationCount] = await Promise.all([
    Token.countDocuments({
      department: department._id,
      dateKey,
      status: 'waiting',
    }),
    Token.countDocuments({
      department: department._id,
      dateKey,
      status: 'in_consultation',
    }),
  ]);

  const tokenNumber = await DailyCounter.getNextSequence(
    department._id,
    dateKey
  );
  const displayCode = formatDisplayCode(department.code, tokenNumber);
  const estimatedWaitMinutes =
    (waitingCount + inConsultationCount) * department.avgConsultationMinutes;

  try {
    const token = await Token.create({
      patient: patientId,
      department: department._id,
      issuedBy: issuedById,
      source,
      tokenNumber,
      displayCode,
      dateKey,
      status: 'waiting',
      estimatedWaitMinutes,
    });

    const populatedToken = await Token.findById(token._id)
      .populate('patient', 'name phone isWalkIn')
      .populate('department', 'name code avgConsultationMinutes isQueuePaused')
      .populate('issuedBy', 'name role');

    const metrics = await calculateTokenQueueMetrics(populatedToken, department);

    return {
      token: populatedToken,
      metrics,
    };
  } catch (error) {
    if (error.code === 11000) {
      throw createHttpError(
        `Patient already has an active token in ${department.name} today`,
        409
      );
    }
    throw error;
  }
}

/**
 * Build a full live queue snapshot for a single department on a given dateKey.
 */
export async function getDepartmentQueueSnapshot(
  departmentId,
  dateKey = getTodayDateKey()
) {
  if (!mongoose.Types.ObjectId.isValid(departmentId)) {
    throw createHttpError('Invalid department ID', 400);
  }

  const department = await Department.findById(departmentId).lean();
  if (!department) {
    throw createHttpError('Department not found', 404);
  }

  const tokens = await Token.find({
    department: department._id,
    dateKey,
  })
    .sort({ tokenNumber: 1 })
    .populate('patient', 'name phone isWalkIn')
    .populate('doctor', 'name specialization')
    .lean();

  const inConsultationTokens = tokens.filter(
    (t) => t.status === 'in_consultation'
  );
  const currentToken = inConsultationTokens[0] || null;
  const inConsultationCount = inConsultationTokens.length;

  const waitingTokens = tokens.filter((t) => t.status === 'waiting');
  const waitingQueue = waitingTokens.map((t, index) => ({
    ...t,
    queuePosition: index + 1,
    patientsAhead: index + inConsultationCount,
    estimatedWaitMinutes:
      (index + inConsultationCount) * department.avgConsultationMinutes,
  }));

  const skippedTokens = tokens.filter((t) => t.status === 'skipped');
  const completedTokens = tokens.filter((t) => t.status === 'completed');
  const cancelledCount = tokens.filter((t) => t.status === 'cancelled').length;

  return {
    dateKey,
    department: {
      _id: department._id,
      name: department.name,
      code: department.code,
      avgConsultationMinutes: department.avgConsultationMinutes,
      isActive: department.isActive,
      isQueuePaused: department.isQueuePaused,
    },
    currentToken,
    inConsultationTokens,
    waitingQueue,
    completedTokens,
    skippedTokens,
    stats: {
      totalToday: tokens.length,
      waitingCount: waitingQueue.length,
      inConsultationCount,
      completedCount: completedTokens.length,
      skippedCount: skippedTokens.length,
      cancelledCount,
    },
  };
}
