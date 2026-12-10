import mongoose from 'mongoose';
import Token from '../models/Token.js';
import User from '../models/User.js';
import {
  calculateTokenQueueMetrics,
  issueTokenForPatient,
} from '../services/queueService.js';
import { getTodayDateKey } from '../utils/dateHelper.js';
import { emitQueueUpdate, QUEUE_EVENT_TYPES } from '../config/socket.js';

/**
 * POST /api/tokens
 * Authenticated patient generates an online virtual token for an active department.
 */
export async function generateOnlineToken(req, res, next) {
  try {
    const { departmentId } = req.body;

    if (!departmentId) {
      return res.status(400).json({
        success: false,
        message: 'departmentId is required',
      });
    }

    const { token, metrics } = await issueTokenForPatient({
      patientId: req.user._id,
      departmentId,
      issuedById: req.user._id,
      source: 'online',
    });

    emitQueueUpdate({
      eventType: QUEUE_EVENT_TYPES.TOKEN_CREATED_ONLINE,
      departmentId,
      token,
      department: token.department,
      patientId: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: 'Virtual token generated successfully',
      token,
      queue: metrics,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/tokens/walk-in
 * Receptionist registers/looks up a walk-in patient and generates a token.
 */
export async function generateWalkInToken(req, res, next) {
  try {
    const { name, phone, email, departmentId } = req.body;

    if (!name || !phone || !departmentId) {
      return res.status(400).json({
        success: false,
        message: 'Patient name, phone number, and departmentId are required',
      });
    }

    // If receptionist is assigned to a specific department, restrict to that department
    if (
      req.user.department &&
      req.user.department._id.toString() !== String(departmentId)
    ) {
      return res.status(403).json({
        success: false,
        message:
          'Access denied: you are not authorized to issue tokens for this department',
      });
    }

    const trimmedPhone = String(phone).trim();
    if (!/^\d{10,15}$/.test(trimmedPhone)) {
      return res.status(400).json({
        success: false,
        message: 'Phone number must be 10 to 15 digits',
      });
    }

    const trimmedName = String(name).trim();
    if (trimmedName.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Patient name must be at least 2 characters',
      });
    }

    let patient = await User.findOne({ phone: trimmedPhone });

    if (patient && patient.role !== 'patient') {
      return res.status(400).json({
        success: false,
        message: 'This phone number belongs to a hospital staff account',
      });
    }

    if (!patient) {
      const normalizedEmail =
        typeof email === 'string' && email.trim()
          ? email.trim().toLowerCase()
          : undefined;

      patient = await User.create({
        name: trimmedName,
        phone: trimmedPhone,
        email: normalizedEmail,
        role: 'patient',
        isWalkIn: true,
      });
    }

    const { token, metrics } = await issueTokenForPatient({
      patientId: patient._id,
      departmentId,
      issuedById: req.user._id,
      source: 'walk_in',
    });

    emitQueueUpdate({
      eventType: QUEUE_EVENT_TYPES.TOKEN_CREATED_WALK_IN,
      departmentId,
      token,
      department: token.department,
      patientId: patient._id,
    });

    return res.status(201).json({
      success: true,
      message: 'Walk-in token generated successfully',
      token,
      queue: metrics,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/tokens/my
 * Patient views their own tokens (today by default, or ?all=true) with live queue metrics.
 */
export async function getMyTokens(req, res, next) {
  try {
    const showAll = req.query.all === 'true';
    const filter = { patient: req.user._id };

    if (!showAll) {
      filter.dateKey = getTodayDateKey();
    }

    const tokens = await Token.find(filter)
      .sort({ createdAt: -1 })
      .populate('department', 'name code avgConsultationMinutes isQueuePaused')
      .populate('doctor', 'name specialization')
      .lean();

    const enrichedTokens = await Promise.all(
      tokens.map(async (token) => {
        const metrics = await calculateTokenQueueMetrics(
          token,
          token.department
        );
        return {
          ...token,
          ...metrics,
        };
      })
    );

    return res.status(200).json({
      success: true,
      count: enrichedTokens.length,
      tokens: enrichedTokens,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/tokens/:id
 * View single token details with live queue position and wait estimate.
 */
export async function getTokenById(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid token ID',
      });
    }

    const token = await Token.findById(req.params.id)
      .populate('patient', 'name phone isWalkIn')
      .populate('department', 'name code avgConsultationMinutes isQueuePaused')
      .populate('doctor', 'name specialization')
      .populate('issuedBy', 'name role')
      .lean();

    if (!token) {
      return res.status(404).json({
        success: false,
        message: 'Token not found',
      });
    }

    if (
      req.user.role === 'patient' &&
      token.patient._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: you cannot view another patient’s token',
      });
    }

    if (
      req.user.role === 'doctor' &&
      (!req.user.department ||
        req.user.department._id.toString() !== token.department._id.toString())
    ) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: token belongs to another department',
      });
    }

    if (
      req.user.role === 'receptionist' &&
      req.user.department &&
      req.user.department._id.toString() !== token.department._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: token belongs to another department',
      });
    }

    const metrics = await calculateTokenQueueMetrics(token, token.department);

    return res.status(200).json({
      success: true,
      token: {
        ...token,
        ...metrics,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/tokens/:id/cancel
 * Patient cancels their own waiting token (or receptionist cancels within authorized scope).
 */
export async function cancelToken(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid token ID',
      });
    }

    const existingToken = await Token.findById(req.params.id);
    if (!existingToken) {
      return res.status(404).json({
        success: false,
        message: 'Token not found',
      });
    }

    if (
      req.user.role === 'patient' &&
      existingToken.patient.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: you can only cancel your own token',
      });
    }

    if (
      req.user.role === 'receptionist' &&
      req.user.department &&
      req.user.department._id.toString() !== existingToken.department.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: token belongs to another department',
      });
    }

    const updatedToken = await Token.findOneAndUpdate(
      { _id: existingToken._id, status: 'waiting' },
      { $set: { status: 'cancelled' } },
      { returnDocument: 'after' }
    )
      .populate('department', 'name code')
      .populate('patient', 'name phone');

    if (!updatedToken) {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel token with status "${existingToken.status}"`,
      });
    }

    emitQueueUpdate({
      eventType: QUEUE_EVENT_TYPES.TOKEN_CANCELLED,
      departmentId: existingToken.department,
      token: updatedToken,
      department: updatedToken.department,
      patientId: existingToken.patient,
    });

    return res.status(200).json({
      success: true,
      message: 'Token cancelled successfully',
      token: updatedToken,
    });
  } catch (error) {
    next(error);
  }
}
