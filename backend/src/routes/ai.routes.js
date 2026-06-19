import express from 'express';
import rateLimit from 'express-rate-limit';
import aiController from '../controllers/ai.controller.js';
import { protect } from '../middlewares/auth.middleware.js';

const router = express.Router();

// Production best practice: Rate limit expensive AI models
const aiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes window
  max: 30, // Limit each IP to 30 requests per window
  message: {
    message: 'Too many AI requests. Please wait 15 minutes before seeking further copilot assistance.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Protect all AI routes under JWT verification
router.use(protect);

router.post('/suggestions', aiRateLimiter, aiController.getDocSuggestions);
router.post('/chat', aiRateLimiter, aiController.chatCopilot);
router.post('/smart-replies', aiRateLimiter, aiController.getSmartReplies);
router.post('/summarize', aiRateLimiter, aiController.summarizeChat);

export default router;
