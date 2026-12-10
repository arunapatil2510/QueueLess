import { Router } from 'express';
import {
  callNextPatient,
  completeToken,
  getDepartmentQueue,
  getMyDepartmentQueue,
  setDoctorQueuePauseState,
  skipToken,
} from '../controllers/queueController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(protect);

// Queue viewing
router.get('/my-department', authorizeRoles('doctor'), getMyDepartmentQueue);
router.get(
  '/department/:departmentId',
  authorizeRoles('doctor', 'receptionist', 'admin'),
  getDepartmentQueue
);

// Doctor queue operations
router.post('/call-next', authorizeRoles('doctor'), callNextPatient);
router.patch('/tokens/:id/complete', authorizeRoles('doctor'), completeToken);
router.patch('/tokens/:id/skip', authorizeRoles('doctor'), skipToken);
router.patch('/pause', authorizeRoles('doctor'), setDoctorQueuePauseState(true));
router.patch('/resume', authorizeRoles('doctor'), setDoctorQueuePauseState(false));

export default router;
