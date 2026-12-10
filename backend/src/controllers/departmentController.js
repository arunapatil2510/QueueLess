import Department from '../models/Department.js';
import { emitQueueUpdate, QUEUE_EVENT_TYPES } from '../config/socket.js';

/**
 * GET /api/departments
 * List all active departments sorted alphabetically.
 */
export async function getActiveDepartments(req, res, next) {
  try {
    const departments = await Department.find({ isActive: true }).sort({
      name: 1,
    });

    return res.status(200).json({
      success: true,
      count: departments.length,
      departments,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/departments/all
 * Admin only: list all departments including inactive ones.
 */
export async function getAllDepartments(req, res, next) {
  try {
    const departments = await Department.find().sort({ name: 1 });

    return res.status(200).json({
      success: true,
      count: departments.length,
      departments,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/departments/:id
 * Get single department details by ID.
 */
export async function getDepartmentById(req, res, next) {
  try {
    const department = await Department.findById(req.params.id);

    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Department not found',
      });
    }

    return res.status(200).json({
      success: true,
      department,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/departments
 * Admin only: create a new department.
 */
export async function createDepartment(req, res, next) {
  try {
    const { name, code, description, avgConsultationMinutes } = req.body;

    if (!name || !code) {
      return res.status(400).json({
        success: false,
        message: 'Department name and code are required',
      });
    }

    const trimmedName = String(name).trim();
    const upperCode = String(code).trim().toUpperCase();

    const existing = await Department.findOne({
      $or: [{ name: trimmedName }, { code: upperCode }],
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'A department with this name or code already exists',
      });
    }

    const department = await Department.create({
      name: trimmedName,
      code: upperCode,
      description: description ? String(description).trim() : '',
      ...(avgConsultationMinutes !== undefined && { avgConsultationMinutes }),
    });

    return res.status(201).json({
      success: true,
      message: 'Department created successfully',
      department,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/departments/:id
 * Admin only: update department details (name, code, description, avgConsultationMinutes).
 */
export async function updateDepartment(req, res, next) {
  try {
    const { name, code, description, avgConsultationMinutes } = req.body;

    const department = await Department.findById(req.params.id);
    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Department not found',
      });
    }

    if (name !== undefined) department.name = String(name).trim();
    if (code !== undefined) department.code = String(code).trim().toUpperCase();
    if (description !== undefined)
      department.description = String(description).trim();
    if (avgConsultationMinutes !== undefined)
      department.avgConsultationMinutes = avgConsultationMinutes;

    await department.save();

    return res.status(200).json({
      success: true,
      message: 'Department updated successfully',
      department,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/departments/:id/status
 * Admin only: activate or deactivate a department.
 */
export async function updateDepartmentStatus(req, res, next) {
  try {
    const { isActive } = req.body;

    if (typeof isActive !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'isActive must be a boolean (true or false)',
      });
    }

    const department = await Department.findById(req.params.id);
    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Department not found',
      });
    }

    department.isActive = isActive;
    await department.save();

    return res.status(200).json({
      success: true,
      message: `Department ${isActive ? 'activated' : 'deactivated'} successfully`,
      department,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/departments/:id/queue-status
 * Admin only: pause or resume a department's queue operations.
 */
export async function updateDepartmentQueueStatus(req, res, next) {
  try {
    const { isQueuePaused } = req.body;

    if (typeof isQueuePaused !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'isQueuePaused must be a boolean (true or false)',
      });
    }

    const department = await Department.findById(req.params.id);
    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Department not found',
      });
    }

    department.isQueuePaused = isQueuePaused;
    await department.save();

    emitQueueUpdate({
      eventType: isQueuePaused
        ? QUEUE_EVENT_TYPES.QUEUE_PAUSED
        : QUEUE_EVENT_TYPES.QUEUE_RESUMED,
      departmentId: department._id,
      department,
    });

    return res.status(200).json({
      success: true,
      message: `Department queue ${isQueuePaused ? 'paused' : 'resumed'} successfully`,
      department,
    });
  } catch (error) {
    next(error);
  }
}
