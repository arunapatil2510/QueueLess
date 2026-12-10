import User from '../models/User.js';
import '../models/Department.js';
import { signToken } from '../utils/jwtHelper.js';

/**
 * Strip sensitive fields before sending a user object in API responses.
 */
function sanitizeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email || null,
    phone: user.phone,
    role: user.role,
    department: user.department || null,
    specialization: user.specialization || '',
    isWalkIn: user.isWalkIn,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

/**
 * POST /api/auth/register
 * Public registration endpoint — strictly creates `patient` accounts only.
 */
export async function registerPatient(req, res, next) {
  try {
    const { name, phone, email, password, role } = req.body;

    if (role && role !== 'patient') {
      return res.status(403).json({
        success: false,
        message:
          'Public registration is restricted to patients. Staff accounts must be created by an Administrator.',
      });
    }

    if (!name || !phone || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, phone number, and password are required',
      });
    }

    const trimmedPhone = String(phone).trim();
    const existingPhone = await User.findOne({ phone: trimmedPhone });
    if (existingPhone) {
      return res.status(409).json({
        success: false,
        message: 'An account with this phone number already exists',
      });
    }

    const normalizedEmail =
      typeof email === 'string' && email.trim()
        ? email.trim().toLowerCase()
        : undefined;

    if (normalizedEmail) {
      const existingEmail = await User.findOne({ email: normalizedEmail });
      if (existingEmail) {
        return res.status(409).json({
          success: false,
          message: 'An account with this email address already exists',
        });
      }
    }

    const user = await User.create({
      name: String(name).trim(),
      phone: trimmedPhone,
      email: normalizedEmail,
      password: String(password),
      role: 'patient',
      isWalkIn: false,
    });

    const token = signToken(user);

    return res.status(201).json({
      success: true,
      message: 'Patient registered successfully',
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/login
 * Authenticates patient, receptionist, doctor, or admin using email or phone + password.
 */
export async function loginUser(req, res, next) {
  try {
    const { identifier, email, phone, password } = req.body;
    const rawIdentifier = (identifier || email || phone || '').toString().trim();

    if (!rawIdentifier || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email or phone number and password are required',
      });
    }

    const query = rawIdentifier.includes('@')
      ? { email: rawIdentifier.toLowerCase() }
      : { phone: rawIdentifier };

    const user = await User.findOne(query)
      .select('+password')
      .populate('department', 'name code');

    if (!user || !user.password) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Account is deactivated. Contact Hospital Administrator.',
      });
    }

    const isMatch = await user.comparePassword(String(password));
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    const token = signToken(user);

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/auth/me
 * Returns the currently authenticated user profile.
 */
export async function getCurrentUser(req, res) {
  return res.status(200).json({
    success: true,
    user: sanitizeUser(req.user),
  });
}
