import mongoose from 'mongoose';
import Department from '../models/Department.js';
import Token from '../models/Token.js';
import { getDepartmentQueueSnapshot } from '../services/queueService.js';
import { getTodayDateKey } from '../utils/dateHelper.js';
import { emitQueueUpdate, QUEUE_EVENT_TYPES } from '../config/socket.js';

function getDoctorDepartmentId(user) {
  return user.department?._id ? user.department._id : user.department;
}

/**
 * GET /api/queue/my-department
 * Doctor views their assigned department's queue for today.
 */
export async function getMyDepartmentQueue(req, res, next) {
  try {
    const deptId = getDoctorDepartmentId(req.user);

    if (!deptId) {
      return res.status(400).json({
        success: false,
        message: 'Doctor is not assigned to any department',
      });
    }

    const snapshot = await getDepartmentQueueSnapshot(deptId);
    return res.status(200).json({
      success: true,
      ...snapshot,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/queue/department/:departmentId
 * Doctor (assigned dept only), Receptionist (authorized dept), or Admin views department queue.
 */
export async function getDepartmentQueue(req, res, next) {
  try {
    const { departmentId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(departmentId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid department ID',
      });
    }

    if (req.user.role === 'doctor') {
      const doctorDeptId = getDoctorDepartmentId(req.user);
      if (!doctorDeptId || doctorDeptId.toString() !== departmentId) {
        return res.status(403).json({
          success: false,
          message:
            'Access denied: doctors can only access their assigned department queue',
        });
      }
    }

    if (
      req.user.role === 'receptionist' &&
      req.user.department &&
      req.user.department._id.toString() !== departmentId
    ) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: unauthorized department',
      });
    }

    const snapshot = await getDepartmentQueueSnapshot(departmentId);
    return res.status(200).json({
      success: true,
      ...snapshot,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/queue/call-next
 * Doctor atomically calls the next waiting patient in their assigned department.
 */
export async function callNextPatient(req, res, next) {
  try {
    const deptId = getDoctorDepartmentId(req.user);
    if (!deptId) {
      return res.status(400).json({
        success: false,
        message: 'Doctor is not assigned to any department',
      });
    }

    const department = await Department.findById(deptId);
    if (!department || !department.isActive) {
      return res.status(400).json({
        success: false,
        message: 'Assigned department is inactive or not found',
      });
    }

    if (department.isQueuePaused) {
      return res.status(409).json({
        success: false,
        message: 'Cannot call next patient while department queue is paused',
      });
    }

    const dateKey = getTodayDateKey();

    const activeConsultation = await Token.findOne({
      department: deptId,
      dateKey,
      status: 'in_consultation',
      doctor: req.user._id,
    });

    if (activeConsultation) {
      return res.status(409).json({
        success: false,
        message: `You already have token ${activeConsultation.displayCode} in consultation. Complete or skip it first.`,
      });
    }

    // Atomic findOneAndUpdate guarantees two doctors cannot claim the same waiting token
    const nextToken = await Token.findOneAndUpdate(
      {
        department: deptId,
        dateKey,
        status: 'waiting',
      },
      {
        $set: {
          status: 'in_consultation',
          doctor: req.user._id,
          calledAt: new Date(),
          estimatedWaitMinutes: 0,
        },
      },
      {
        sort: { tokenNumber: 1 },
        returnDocument: 'after',
      }
    )
      .populate('patient', 'name phone isWalkIn')
      .populate('department', 'name code')
      .populate('doctor', 'name specialization');

    if (!nextToken) {
      return res.status(404).json({
        success: false,
        message: 'No waiting patients in the queue',
      });
    }

    emitQueueUpdate({
      eventType: QUEUE_EVENT_TYPES.TOKEN_CALLED,
      departmentId: deptId,
      token: nextToken,
      department: nextToken.department,
      patientId: nextToken.patient?._id || nextToken.patient,
    });

    return res.status(200).json({
      success: true,
      message: `Called token ${nextToken.displayCode}`,
      token: nextToken,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/queue/tokens/:id/complete
 * Doctor marks an in-consultation token in their assigned department as completed.
 */
export async function completeToken(req, res, next) {
  try {
    const deptId = getDoctorDepartmentId(req.user);
    if (!deptId) {
      return res.status(400).json({
        success: false,
        message: 'Doctor is not assigned to any department',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid token ID',
      });
    }

    const existing = await Token.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Token not found',
      });
    }

    if (existing.department.toString() !== deptId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: token belongs to another department',
      });
    }

    const updated = await Token.findOneAndUpdate(
      {
        _id: existing._id,
        department: deptId,
        status: 'in_consultation',
      },
      {
        $set: {
          status: 'completed',
          completedAt: new Date(),
          doctor: req.user._id,
        },
      },
      { returnDocument: 'after' }
    )
      .populate('patient', 'name phone')
      .populate('department', 'name code');

    if (!updated) {
      return res.status(400).json({
        success: false,
        message: `Only an in_consultation token can be completed (current status: "${existing.status}")`,
      });
    }

    emitQueueUpdate({
      eventType: QUEUE_EVENT_TYPES.TOKEN_COMPLETED,
      departmentId: deptId,
      token: updated,
      department: updated.department,
      patientId: existing.patient,
    });

    return res.status(200).json({
      success: true,
      message: `Token ${updated.displayCode} marked as completed`,
      token: updated,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/queue/tokens/:id/skip
 * Doctor skips a waiting or in-consultation token in their assigned department.
 */
export async function skipToken(req, res, next) {
  try {
    const deptId = getDoctorDepartmentId(req.user);
    if (!deptId) {
      return res.status(400).json({
        success: false,
        message: 'Doctor is not assigned to any department',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid token ID',
      });
    }

    const existing = await Token.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Token not found',
      });
    }

    if (existing.department.toString() !== deptId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: token belongs to another department',
      });
    }

    const updated = await Token.findOneAndUpdate(
      {
        _id: existing._id,
        department: deptId,
        status: { $in: ['waiting', 'in_consultation'] },
      },
      {
        $set: {
          status: 'skipped',
          doctor: req.user._id,
        },
      },
      { returnDocument: 'after' }
    )
      .populate('patient', 'name phone')
      .populate('department', 'name code');

    if (!updated) {
      return res.status(400).json({
        success: false,
        message: `Cannot skip token with status "${existing.status}"`,
      });
    }

    emitQueueUpdate({
      eventType: QUEUE_EVENT_TYPES.TOKEN_SKIPPED,
      departmentId: deptId,
      token: updated,
      department: updated.department,
      patientId: existing.patient,
    });

    return res.status(200).json({
      success: true,
      message: `Token ${updated.displayCode} skipped`,
      token: updated,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/queue/pause & PATCH /api/queue/resume
 * Doctor pauses or resumes queue operations for their assigned department.
 */
export function setDoctorQueuePauseState(isPaused) {
  return async (req, res, next) => {
    try {
      const deptId = getDoctorDepartmentId(req.user);
      if (!deptId) {
        return res.status(400).json({
          success: false,
          message: 'Doctor is not assigned to any department',
        });
      }

      const department = await Department.findByIdAndUpdate(
        deptId,
        { $set: { isQueuePaused: isPaused } },
        { returnDocument: 'after' }
      );

      if (!department) {
        return res.status(404).json({
          success: false,
          message: 'Department not found',
        });
      }

      emitQueueUpdate({
        eventType: isPaused
          ? QUEUE_EVENT_TYPES.QUEUE_PAUSED
          : QUEUE_EVENT_TYPES.QUEUE_RESUMED,
        departmentId: deptId,
        department,
      });

      return res.status(200).json({
        success: true,
        message: `Department queue ${isPaused ? 'paused' : 'resumed'}`,
        department,
      });
    } catch (error) {
      next(error);
    }
  };
}
