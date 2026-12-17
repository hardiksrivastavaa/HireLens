import { Router } from 'express';
import { me } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

// Sign-up, sign-in and sign-out are handled by Clerk on the frontend.
router.get('/me', protect, me);

export default router;
