import { Router } from 'express';
import {
  createDepartment,
  getActiveDepartments,
  getAllDepartments,
  getDepartmentById,
  updateDepartment,
  updateDepartmentQueueStatus,
  updateDepartmentStatus,
} from '../controllers/departmentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = Router();

// Public routes for viewing active departments
router.get('/', getActiveDepartments);

// Admin-only routes (keep /all before /:id so "all" is not treated as an ID)
router.get('/all', protect, authorizeRoles('admin'), getAllDepartments);
router.post('/', protect, authorizeRoles('admin'), createDepartment);
router.put('/:id', protect, authorizeRoles('admin'), updateDepartment);
router.patch(
  '/:id/status',
  protect,
  authorizeRoles('admin'),
  updateDepartmentStatus
);
router.patch(
  '/:id/queue-status',
  protect,
  authorizeRoles('admin'),
  updateDepartmentQueueStatus
);

// Public route for single department details
router.get('/:id', getDepartmentById);

export default router;
