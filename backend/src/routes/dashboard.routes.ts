import { Router } from 'express';
import { productivity, stats } from '../controllers/dashboard.controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/stats', stats);
router.get('/productivity', productivity);

export default router;

