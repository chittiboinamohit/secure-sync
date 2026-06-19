import express from 'express';
import privateChatController from '../controllers/privateChat.controller.js';
import { protect } from '../middlewares/auth.middleware.js';

const router = express.Router();

// Enforce authentication across all conversation actions
router.use(protect);

router.post('/', privateChatController.getOrCreateChat);
router.get('/', privateChatController.listChats);
router.get('/:id/messages', privateChatController.getChatMessages);
router.post('/:id/read', privateChatController.readChatMessages);

export default router;
