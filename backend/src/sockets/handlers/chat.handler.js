import { SOCKET_EVENTS } from '../../constants/socketEvents.js';
import Message from '../../models/Message.js';
import logger from '../../utils/logger.js';

export const registerChatHandlers = (io, socket) => {
  // Listen for active users posting live text comments in the workspace
  socket.on(SOCKET_EVENTS.SEND_MESSAGE, async ({ documentId, content }) => {
    try {
      if (!documentId || !content) return;

      // Create new persistent database record
      const message = await Message.create({
        documentId,
        sender: socket.user.id,
        content,
      });

      // Populate user info to display proper chat names on clients
      const populatedMessage = await message.populate('sender', 'username email');

      // Broadcast message to all active editors inside the document workspace
      io.to(documentId).emit(SOCKET_EVENTS.RECEIVE_MESSAGE, populatedMessage);
      
      logger.debug(`Chat message broadcasted in document room ${documentId} from ${socket.user.id}`);
    } catch (error) {
      logger.error(`Error broadcasting chat message: ${error.message}`);
      socket.emit(SOCKET_EVENTS.ERROR, { message: `Failed to send chat message: ${error.message}` });
    }
  });
};

export default registerChatHandlers;
