import { Router } from 'express';
import User from '../models/User.js';

const router = Router();

/**
 * GET /api/doctors
 * Public endpoint returning active Admin-created doctor profiles for the landing page.
 * Never exposes phone, email, password, or internal staff flags.
 */
router.get('/', async (_req, res, next) => {
  try {
    const doctors = await User.find({ role: 'doctor', isActive: true })
      .select(
        'name specialization qualification experienceYears profileImage bio availability department'
      )
      .populate('department', 'name code')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: doctors.length,
      doctors,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
