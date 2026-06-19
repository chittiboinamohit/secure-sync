import express from 'express';
import { signupUser, loginUser, searchUsers } from '../controllers/authController.js';
import { protect } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Public route to register new platform users
router.post('/signup', signupUser);
router.post('/register', signupUser);

// Public route to authenticate returning users
router.post('/login', loginUser);

// Protected route to test JWT session authorization
router.get('/profile', protect, (req, res) => {
  return res.status(200).json({
    message: "Access granted to secure profile session",
    user: req.user,
  });
});

// Search active platform users for direct messaging threads
router.get('/users/search', protect, searchUsers);

export default router;
