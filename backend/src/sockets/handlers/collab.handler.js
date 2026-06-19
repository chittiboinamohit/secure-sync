import { SOCKET_EVENTS } from '../../constants/socketEvents.js';
import collabService from '../../services/collab.service.js';
import logger from '../../utils/logger.js';

export const registerCollabHandlers = (io, socket) => {
  // Join specific document sync channel
  socket.on(SOCKET_EVENTS.JOIN_DOCUMENT, async (documentId) => {
    try {
      if (!documentId) return;

      // Verify authorization before joining room
      await collabService.getDocumentById(documentId, socket.user.id);
      
      socket.join(documentId);
      logger.debug(`User ${socket.user.id} joined document sync channel: ${documentId}`);
    } catch (error) {
      socket.emit(SOCKET_EVENTS.ERROR, { message: `Join failure: ${error.message}` });
    }
  });

  // Leave specific document sync channel
  socket.on(SOCKET_EVENTS.LEAVE_DOCUMENT, (documentId) => {
    if (!documentId) return;
    socket.leave(documentId);
    logger.debug(`User ${socket.user.id} left document sync channel: ${documentId}`);
  });

  // Broadcast text/layout mutations to other active editors
  socket.on(SOCKET_EVENTS.DOCUMENT_EDIT, async ({ documentId, content }) => {
    try {
      if (!documentId) return;
      
      // Emit changes immediately to all other connected workspace collaborators
      socket.to(documentId).emit(SOCKET_EVENTS.DOCUMENT_EDIT, { content });
    } catch (error) {
      socket.emit(SOCKET_EVENTS.ERROR, { message: `Sync mutation error: ${error.message}` });
    }
  });
};

export default registerCollabHandlers;
