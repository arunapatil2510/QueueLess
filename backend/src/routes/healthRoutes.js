import { Router } from 'express';
import { getDatabaseStatus } from '../config/db.js';

const router = Router();

/**
 * GET /api/health
 * Returns Express server status and live MongoDB connection status.
 */
router.get('/', (req, res) => {
  const database = getDatabaseStatus();
  const isDbConnected = database.readyState === 1;

  res.status(isDbConnected ? 200 : 503).json({
    success: isDbConnected,
    server: 'running',
    database,
    timestamp: new Date().toISOString(),
  });
});

export default router;
