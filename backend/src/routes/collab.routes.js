import express from 'express';
import collabController from '../controllers/collab.controller.js';
import { protect } from '../middlewares/auth.middleware.js';

const router = express.Router();

// Enforce JWT authentication across all collaborative actions
router.use(protect);

router.post('/', collabController.createDoc);
router.get('/', collabController.getDocs);
router.get('/:id', collabController.getDoc);
router.put('/:id', collabController.updateDoc);
router.post('/:id/collaborate', collabController.inviteCollaborator);

export default router;
