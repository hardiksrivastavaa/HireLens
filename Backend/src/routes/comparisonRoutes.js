import { Router } from 'express';
import {
  createComparison,
  listComparisons,
  getStats,
  listSaved,
  getComparison,
  deleteComparison,
} from '../controllers/comparisonController.js';
import { protect } from '../middleware/authMiddleware.js';
import { comparisonLimiter } from '../middleware/rateLimiter.js';
import { comparisonUpload } from '../middleware/uploadMiddleware.js';

const router = Router();

router.use(protect);

router
  .route('/')
  .post(comparisonLimiter, comparisonUpload, createComparison)
  .get(listComparisons);

// Must come before "/:id" so "stats" and "saved" are not read as ids.
router.get('/stats', getStats);
router.get('/saved', listSaved);

router.route('/:id').get(getComparison).delete(deleteComparison);

export default router;
