import express from 'express';
import authRoutes from './authRoutes.js';
import collabRoutes from './collab.routes.js';
import aiRoutes from './ai.routes.js';
import privateChatRoutes from './privateChat.routes.js';

const router = express.Router();

// Mount domain routes under distinct namespaces
router.use('/auth', authRoutes);
router.use('/documents', collabRoutes);
router.use('/ai', aiRoutes);
router.use('/conversations', privateChatRoutes);

export default router;
