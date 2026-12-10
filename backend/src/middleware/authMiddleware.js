import User from '../models/User.js';
import '../models/Department.js';
import { verifyToken } from '../utils/jwtHelper.js';

/**
 * Verify Bearer JWT token and attach the authenticated user (without password) to req.user.
 */
export async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized: missing Bearer token',
      });
    }

    const token = authHeader.split(' ')[1]?.trim();
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized: empty token',
      });
    }

    const decoded = verifyToken(token);

    const user = await User.findById(decoded.id)
      .select('-password')
      .populate('department', 'name code');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized: user no longer exists',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Account is deactivated. Contact Hospital Administrator.',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message:
        error.name === 'TokenExpiredError'
          ? 'Session expired. Please log in again.'
          : 'Not authorized: invalid token',
    });
  }
}
