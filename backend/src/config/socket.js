import mongoose from 'mongoose';
import { Server } from 'socket.io';
import Token from '../models/Token.js';
import User from '../models/User.js';
import '../models/Department.js';
import { getTodayDateKey } from '../utils/dateHelper.js';
import { verifyToken } from '../utils/jwtHelper.js';

let ioInstance = null;

export const QUEUE_EVENT_TYPES = {
  TOKEN_CREATED_ONLINE: 'token:created_online',
  TOKEN_CREATED_WALK_IN: 'token:created_walk_in',
  TOKEN_CANCELLED: 'token:cancelled',
  TOKEN_CALLED: 'token:called',
  TOKEN_COMPLETED: 'token:completed',
  TOKEN_SKIPPED: 'token:skipped',
  QUEUE_PAUSED: 'queue:paused',
  QUEUE_RESUMED: 'queue:resumed',
};

function departmentRoom(departmentId) {
  return `department:${departmentId}`;
}

function userRoom(userId) {
  return `user:${userId}`;
}

async function canSubscribeToDepartment(user, departmentId) {
  if (!mongoose.Types.ObjectId.isValid(departmentId)) {
    return { allowed: false, reason: 'Invalid department ID' };
  }

  if (user.role === 'admin') {
    return { allowed: true };
  }

  if (user.role === 'doctor') {
    const assignedId = user.department?._id?.toString();
    if (!assignedId || assignedId !== departmentId) {
      return {
        allowed: false,
        reason: 'Doctors can only subscribe to their assigned department',
      };
    }
    return { allowed: true };
  }

  if (user.role === 'receptionist') {
    const assignedId = user.department?._id?.toString();
    if (assignedId && assignedId !== departmentId) {
      return {
        allowed: false,
        reason: 'Receptionist is not authorized for this department',
      };
    }
    return { allowed: true };
  }

  if (user.role === 'patient') {
    const hasActiveToken = await Token.exists({
      patient: user._id,
      department: departmentId,
      dateKey: getTodayDateKey(),
      status: { $in: ['waiting', 'in_consultation'] },
    });

    if (!hasActiveToken) {
      return {
        allowed: false,
        reason:
          'Patients can only subscribe to departments where they hold an active token today',
      };
    }
    return { allowed: true };
  }

  return { allowed: false, reason: 'Unauthorized role' };
}

/**
 * Initialize Socket.IO on the Node HTTP server with JWT auth and role-based rooms.
 */
export function initSocket(httpServer, clientOrigin) {
  const io = new Server(httpServer, {
    cors: {
      origin: clientOrigin,
      methods: ['GET', 'POST', 'PUT', 'PATCH'],
      credentials: true,
    },
  });

  // Authenticate every socket connection via JWT
  io.use(async (socket, next) => {
    try {
      const rawAuth =
        socket.handshake.auth?.token || socket.handshake.headers?.authorization;

      if (!rawAuth || typeof rawAuth !== 'string') {
        return next(new Error('Unauthorized: missing authentication token'));
      }

      const token = rawAuth.startsWith('Bearer ')
        ? rawAuth.split(' ')[1]?.trim()
        : rawAuth.trim();

      if (!token) {
        return next(new Error('Unauthorized: empty authentication token'));
      }

      const decoded = verifyToken(token);
      const user = await User.findById(decoded.id)
        .select('-password')
        .populate('department', 'name code');

      if (!user || !user.isActive) {
        return next(new Error('Unauthorized: user not found or inactive'));
      }

      socket.user = user;
      return next();
    } catch (error) {
      return next(
        new Error(
          error.name === 'TokenExpiredError'
            ? 'Unauthorized: token expired'
            : 'Unauthorized: invalid token'
        )
      );
    }
  });

  io.on('connection', (socket) => {
    const { user } = socket;

    // Personal room for user-specific notifications
    socket.join(userRoom(user._id.toString()));

    if (user.role === 'admin') {
      socket.join('admin:monitor');
    }

    if (
      (user.role === 'doctor' || user.role === 'receptionist') &&
      user.department?._id
    ) {
      socket.join(departmentRoom(user.department._id.toString()));
    }

    socket.on('department:subscribe', async (payload, ack) => {
      try {
        const departmentId = String(payload?.departmentId || '');
        const check = await canSubscribeToDepartment(user, departmentId);

        if (!check.allowed) {
          if (typeof ack === 'function') {
            ack({ success: false, message: check.reason });
          }
          return;
        }

        await socket.join(departmentRoom(departmentId));
        if (typeof ack === 'function') {
          ack({ success: true, departmentId });
        }
      } catch {
        if (typeof ack === 'function') {
          ack({ success: false, message: 'Failed to subscribe to department' });
        }
      }
    });

    socket.on('department:unsubscribe', async (payload, ack) => {
      const departmentId = String(payload?.departmentId || '');
      if (mongoose.Types.ObjectId.isValid(departmentId)) {
        await socket.leave(departmentRoom(departmentId));
      }
      if (typeof ack === 'function') {
        ack({ success: true, departmentId });
      }
    });
  });

  ioInstance = io;
  return io;
}

/**
 * Emit a sanitized real-time queue update event to authorized rooms after DB success.
 * Never includes sensitive patient PII (phone, email, etc.).
 */
export function emitQueueUpdate({
  eventType,
  departmentId,
  token = null,
  department = null,
  patientId = null,
}) {
  if (!ioInstance || !departmentId) {
    return;
  }

  const deptIdStr = departmentId.toString();
  const payload = {
    eventType,
    departmentId: deptIdStr,
    timestamp: new Date().toISOString(),
  };

  if (department) {
    payload.department = {
      _id: department._id?.toString() || deptIdStr,
      name: department.name,
      code: department.code,
      isActive: department.isActive,
      isQueuePaused: department.isQueuePaused,
    };
  }

  if (token) {
    payload.token = {
      _id: token._id?.toString(),
      displayCode: token.displayCode,
      tokenNumber: token.tokenNumber,
      status: token.status,
      source: token.source,
    };
  }

  const targetRooms = [departmentRoom(deptIdStr), 'admin:monitor'];
  if (patientId) {
    targetRooms.push(userRoom(patientId.toString()));
  }

  // Socket.IO deduplicates sockets present in multiple target rooms in a single .to() call
  ioInstance.to(targetRooms).emit('queue:updated', payload);
}
