import { Router } from 'express';
import {
  assignStaffDepartment,
  createStaffAccount,
  getAdminStats,
  listAndSearchUsers,
  updateStaffAccount,
  updateStaffStatus,
} from '../controllers/adminController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = Router();

// Strictly restrict all admin routes to authenticated administrators
router.use(protect, authorizeRoles('admin'));

// Staff management (doctors & receptionists)
router.post('/staff', createStaffAccount);
router.put('/staff/:id', updateStaffAccount);
router.patch('/staff/:id/department', assignStaffDepartment);
router.patch('/staff/:id/status', updateStaffStatus);

// User directory (patients, doctors, receptionists)
router.get('/users', listAndSearchUsers);

// Dashboard statistics
router.get('/stats', getAdminStats);

export default router;
