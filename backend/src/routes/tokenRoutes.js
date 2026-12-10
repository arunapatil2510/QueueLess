import { Router } from 'express';
import {
  cancelToken,
  generateOnlineToken,
  generateWalkInToken,
  getMyTokens,
  getTokenById,
} from '../controllers/tokenController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(protect);

// Patient online token endpoints
router.post('/', authorizeRoles('patient'), generateOnlineToken);
router.get('/my', authorizeRoles('patient'), getMyTokens);

// Receptionist walk-in token endpoint
router.post('/walk-in', authorizeRoles('receptionist'), generateWalkInToken);

// Shared token endpoints (with strict ownership/department checks inside controller)
router.get(
  '/:id',
  authorizeRoles('patient', 'receptionist', 'doctor', 'admin'),
  getTokenById
);
router.patch(
  '/:id/cancel',
  authorizeRoles('patient', 'receptionist'),
  cancelToken
);

export default router;
