import mongoose from 'mongoose';
import Department from '../models/Department.js';
import Token from '../models/Token.js';
import User from '../models/User.js';
import { getTodayDateKey } from '../utils/dateHelper.js';

const STAFF_ROLES = ['doctor', 'receptionist'];

function sanitizeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email || null,
    phone: user.phone,
    role: user.role,
    department: user.department || null,
    specialization: user.specialization || '',
    qualification: user.qualification || '',
    experienceYears: user.experienceYears ?? 0,
    profileImage: user.profileImage || '',
    bio: user.bio || '',
    availability: user.availability || '',
    isWalkIn: user.isWalkIn,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

async function validateDepartmentIfProvided(departmentId) {
  if (departmentId === undefined || departmentId === null || departmentId === '') {
    return null;
  }

  if (!mongoose.Types.ObjectId.isValid(departmentId)) {
    const err = new Error('Invalid department ID');
    err.statusCode = 400;
    throw err;
  }

  const department = await Department.findById(departmentId);
  if (!department) {
    const err = new Error('Department not found');
    err.statusCode = 404;
    throw err;
  }

  return department._id;
}

/**
 * POST /api/admin/staff
 * Admin creates a doctor or receptionist account with optional department assignment.
 */
export async function createStaffAccount(req, res, next) {
  try {
    const {
      name,
      email,
      phone,
      password,
      role,
      departmentId,
      specialization,
      qualification,
      experienceYears,
      profileImage,
      bio,
      availability,
    } = req.body;

    if (!name || !phone || !password || !role) {
      return res.status(400).json({
        success: false,
        message: 'Name, phone, password, and role are required',
      });
    }

    if (!STAFF_ROLES.includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Staff role must be either "doctor" or "receptionist"',
      });
    }

    const uploadedImagePath = req.file
      ? req.file.cloudinaryUrl || `/uploads/doctors/${req.file.filename}`
      : typeof profileImage === 'string' && profileImage.trim()
      ? profileImage.trim()
      : '';

    let parsedExperience = 0;
    if (role === 'doctor') {
      if (!departmentId) {
        return res.status(400).json({
          success: false,
          message: 'Department is required for doctor accounts',
        });
      }
      if (!specialization || !String(specialization).trim()) {
        return res.status(400).json({
          success: false,
          message: 'Specialization is required for doctor accounts',
        });
      }
      if (!qualification || !String(qualification).trim()) {
        return res.status(400).json({
          success: false,
          message: 'Qualification (e.g., MBBS, MD, MS) is required for doctors',
        });
      }
      if (
        experienceYears === undefined ||
        experienceYears === null ||
        experienceYears === ''
      ) {
        return res.status(400).json({
          success: false,
          message: 'Years of experience is required for doctor accounts',
        });
      }
      parsedExperience = Number(experienceYears);
      if (Number.isNaN(parsedExperience) || parsedExperience < 0) {
        return res.status(400).json({
          success: false,
          message: 'Years of experience must be a valid non-negative number',
        });
      }
      if (!uploadedImagePath) {
        return res.status(400).json({
          success: false,
          message: 'Profile photograph is required for doctor accounts',
        });
      }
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

    const validDepartmentId = await validateDepartmentIfProvided(departmentId);

    const staff = await User.create({
      name: String(name).trim(),
      phone: trimmedPhone,
      email: normalizedEmail,
      password: String(password),
      role,
      department: validDepartmentId,
      specialization:
        role === 'doctor' && specialization ? String(specialization).trim() : '',
      qualification:
        role === 'doctor' && qualification ? String(qualification).trim() : '',
      experienceYears: role === 'doctor' ? parsedExperience : 0,
      profileImage: role === 'doctor' ? uploadedImagePath : '',
      bio: role === 'doctor' && bio ? String(bio).trim() : '',
      availability:
        role === 'doctor' && availability ? String(availability).trim() : '',
      isWalkIn: false,
      isActive: true,
    });

    const populated = await User.findById(staff._id)
      .select('-password')
      .populate('department', 'name code');

    return res.status(201).json({
      success: true,
      message: `${role} account created successfully`,
      staff: sanitizeUser(populated),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/admin/staff/:id
 * Admin updates doctor or receptionist details and department assignment.
 */
export async function updateStaffAccount(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid staff ID',
      });
    }

    const staff = await User.findById(req.params.id);
    if (!staff) {
      return res.status(404).json({
        success: false,
        message: 'Staff account not found',
      });
    }

    if (!STAFF_ROLES.includes(staff.role)) {
      return res.status(400).json({
        success: false,
        message: 'Target user is not a doctor or receptionist',
      });
    }

    const {
      name,
      phone,
      email,
      specialization,
      qualification,
      experienceYears,
      profileImage,
      bio,
      availability,
      departmentId,
    } = req.body;

    if (phone !== undefined) {
      const trimmedPhone = String(phone).trim();
      const dupPhone = await User.findOne({
        phone: trimmedPhone,
        _id: { $ne: staff._id },
      });
      if (dupPhone) {
        return res.status(409).json({
          success: false,
          message: 'Another account already uses this phone number',
        });
      }
      staff.phone = trimmedPhone;
    }

    if (email !== undefined) {
      const normalizedEmail =
        typeof email === 'string' && email.trim()
          ? email.trim().toLowerCase()
          : undefined;
      if (normalizedEmail) {
        const dupEmail = await User.findOne({
          email: normalizedEmail,
          _id: { $ne: staff._id },
        });
        if (dupEmail) {
          return res.status(409).json({
            success: false,
            message: 'Another account already uses this email address',
          });
        }
      }
      staff.email = normalizedEmail;
    }

    if (name !== undefined) staff.name = String(name).trim();
    if (staff.role === 'doctor') {
      if (specialization !== undefined) {
        staff.specialization = String(specialization).trim();
      }
      if (qualification !== undefined) {
        staff.qualification = String(qualification).trim();
      }
      if (experienceYears !== undefined && experienceYears !== '') {
        const parsed = Number(experienceYears);
        if (Number.isNaN(parsed) || parsed < 0) {
          return res.status(400).json({
            success: false,
            message: 'Years of experience must be a valid non-negative number',
          });
        }
        staff.experienceYears = parsed;
      }
      if (bio !== undefined) {
        staff.bio = String(bio).trim();
      }
      if (availability !== undefined) {
        staff.availability = String(availability).trim();
      }
      if (req.file) {
        staff.profileImage =
          req.file.cloudinaryUrl || `/uploads/doctors/${req.file.filename}`;
      } else if (typeof profileImage === 'string' && profileImage.trim()) {
        staff.profileImage = profileImage.trim();
      }
    }

    if (departmentId !== undefined) {
      staff.department = await validateDepartmentIfProvided(departmentId);
    }

    await staff.save();

    const updated = await User.findById(staff._id)
      .select('-password')
      .populate('department', 'name code');

    return res.status(200).json({
      success: true,
      message: 'Staff account updated successfully',
      staff: sanitizeUser(updated),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/admin/staff/:id/department
 * Admin assigns or reassigns a doctor or receptionist to a department.
 */
export async function assignStaffDepartment(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid staff ID',
      });
    }

    const staff = await User.findById(req.params.id);
    if (!staff) {
      return res.status(404).json({
        success: false,
        message: 'Staff account not found',
      });
    }

    if (!STAFF_ROLES.includes(staff.role)) {
      return res.status(400).json({
        success: false,
        message: 'Only doctors and receptionists can be assigned to departments',
      });
    }

    const { departmentId } = req.body;
    if (staff.role === 'doctor' && !departmentId) {
      return res.status(400).json({
        success: false,
        message: 'A valid departmentId is required for doctors',
      });
    }

    staff.department = await validateDepartmentIfProvided(departmentId);
    await staff.save();

    const updated = await User.findById(staff._id)
      .select('-password')
      .populate('department', 'name code');

    return res.status(200).json({
      success: true,
      message: 'Department assignment updated successfully',
      staff: sanitizeUser(updated),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/admin/staff/:id/status
 * Admin activates or deactivates a staff account.
 */
export async function updateStaffStatus(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid staff ID',
      });
    }

    const { isActive } = req.body;
    if (typeof isActive !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'isActive must be a boolean (true or false)',
      });
    }

    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot change your own active status',
      });
    }

    const staff = await User.findById(req.params.id);
    if (!staff) {
      return res.status(404).json({
        success: false,
        message: 'Staff account not found',
      });
    }

    if (!STAFF_ROLES.includes(staff.role)) {
      return res.status(400).json({
        success: false,
        message: 'Target user is not a doctor or receptionist',
      });
    }

    staff.isActive = isActive;
    await staff.save();

    const updated = await User.findById(staff._id)
      .select('-password')
      .populate('department', 'name code');

    return res.status(200).json({
      success: true,
      message: `Staff account ${isActive ? 'activated' : 'deactivated'} successfully`,
      staff: sanitizeUser(updated),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/admin/users
 * Admin lists and searches patients, doctors, and receptionists.
 * Query params: ?role=patient|doctor|receptionist&search=...&departmentId=...&isActive=true|false
 */
export async function listAndSearchUsers(req, res, next) {
  try {
    const { role, search, departmentId, isActive } = req.query;
    const filter = {};

    if (role) {
      if (!['patient', 'doctor', 'receptionist', 'admin'].includes(role)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid role filter',
        });
      }
      filter.role = role;
    } else {
      filter.role = { $in: ['patient', 'doctor', 'receptionist'] };
    }

    if (departmentId) {
      if (!mongoose.Types.ObjectId.isValid(departmentId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid departmentId filter',
        });
      }
      filter.department = departmentId;
    }

    if (isActive !== undefined) {
      if (isActive !== 'true' && isActive !== 'false') {
        return res.status(400).json({
          success: false,
          message: 'isActive filter must be true or false',
        });
      }
      filter.isActive = isActive === 'true';
    }

    if (search && String(search).trim()) {
      const escaped = String(search)
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [{ name: regex }, { phone: regex }, { email: regex }];
    }

    const users = await User.find(filter)
      .select('-password')
      .populate('department', 'name code')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: users.length,
      users: users.map(sanitizeUser),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/admin/stats
 * Admin dashboard summary metrics for users, departments, and today's queues.
 */
export async function getAdminStats(req, res, next) {
  try {
    const dateKey = getTodayDateKey();

    const [
      totalPatients,
      totalDoctors,
      totalReceptionists,
      totalActiveDepartments,
      todayTotalTokens,
      waitingTokens,
      inConsultationTokens,
      completedConsultations,
      skippedTokens,
      cancelledTokens,
    ] = await Promise.all([
      User.countDocuments({ role: 'patient' }),
      User.countDocuments({ role: 'doctor' }),
      User.countDocuments({ role: 'receptionist' }),
      Department.countDocuments({ isActive: true }),
      Token.countDocuments({ dateKey }),
      Token.countDocuments({ dateKey, status: 'waiting' }),
      Token.countDocuments({ dateKey, status: 'in_consultation' }),
      Token.countDocuments({ dateKey, status: 'completed' }),
      Token.countDocuments({ dateKey, status: 'skipped' }),
      Token.countDocuments({ dateKey, status: 'cancelled' }),
    ]);

    return res.status(200).json({
      success: true,
      dateKey,
      stats: {
        totalPatients,
        totalDoctors,
        totalReceptionists,
        totalActiveDepartments,
        todayTotalTokens,
        waitingTokens,
        inConsultationTokens,
        completedConsultations,
        skippedTokens,
        cancelledTokens,
      },
    });
  } catch (error) {
    next(error);
  }
}
