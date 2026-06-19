import { SOCKET_EVENTS } from '../../constants/socketEvents.js';
import privateChatService from '../../services/privateChat.service.js';
import Conversation from '../../models/Conversation.js';
import logger from '../../utils/logger.js';

export const registerPrivateChatHandlers = (io, socket) => {
  
  // Join the direct messaging thread chat room
  socket.on('join-conversation', async (conversationId) => {
    try {
      if (!conversationId) return;

      // Verify the user is an active participant in this conversation
      const conversation = await Conversation.findById(conversationId);
      if (!conversation) return;

      const isParticipant = conversation.participants.some(
        pId => pId.toString() === socket.user.id.toString()
      );

      if (!isParticipant) {
        socket.emit(SOCKET_EVENTS.ERROR, { message: 'Unauthorized access to chat room' });
        return;
      }

      socket.join(`conversation:${conversationId}`);
      logger.debug(`User ${socket.user.id} joined direct message thread: ${conversationId}`);
    } catch (error) {
      socket.emit(SOCKET_EVENTS.ERROR, { message: `Join conversation error: ${error.message}` });
    }
  });

  // Leave direct messaging room
  socket.on('leave-conversation', (conversationId) => {
    if (!conversationId) return;
    socket.leave(`conversation:${conversationId}`);
    logger.debug(`User ${socket.user.id} left direct message thread: ${conversationId}`);
  });

  // Send a private Direct Message to a recipient
  socket.on('send-private-message', async ({ conversationId, content }) => {
    try {
      if (!conversationId || !content) return;

      // Persist the message in MongoDB and get populated sender data
      const message = await privateChatService.sendPrivateMessage(
        conversationId,
        socket.user.id,
        content
      );

      // 1. Broadcast the message to participants currently in the active conversation room
      io.to(`conversation:${conversationId}`).emit('receive-private-message', message);

      // 2. Identify the other participant to trigger background notifications
      const conversation = await Conversation.findById(conversationId);
      if (!conversation) return;

      const recipientId = conversation.participants.find(
        pId => pId.toString() !== socket.user.id.toString()
      );

      if (recipientId) {
        // Emit a background alert message payload to the recipient's private user channel
        io.to(`user:${recipientId}`).emit('new-message-notification', {
          conversationId,
          messagePreview: message
        });
      }
      
      logger.debug(`Direct Message routed from ${socket.user.id} inside conversation ${conversationId}`);
    } catch (error) {
      logger.error(`Error sending direct message: ${error.message}`);
      socket.emit(SOCKET_EVENTS.ERROR, { message: `Failed to send message: ${error.message}` });
    }
  });

  // Direct DM typing indicators
  socket.on('dm-typing-start', ({ conversationId, username }) => {
    if (!conversationId) return;
    socket.to(`conversation:${conversationId}`).emit('dm-typing-start', {
      userId: socket.user.id,
      username
    });
  });

  socket.on('dm-typing-stop', ({ conversationId }) => {
    if (!conversationId) return;
    socket.to(`conversation:${conversationId}`).emit('dm-typing-stop', {
      userId: socket.user.id
    });
  });

  // Read receipts and live checkmarks sync
  socket.on('mark-conversation-read', async ({ conversationId }) => {
    try {
      if (!conversationId) return;

      // Update database message flags to read: true
      await privateChatService.markConversationAsRead(conversationId, socket.user.id);

      // Broadcast receipt to the room so the sender's client can render double-checks
      socket.to(`conversation:${conversationId}`).emit('conversation-read', {
        conversationId,
        readBy: socket.user.id,
        readAt: new Date()
      });
      
      logger.debug(`Conversation ${conversationId} marked read by User ${socket.user.id}`);
    } catch (error) {
      logger.error(`Error marking conversation read: ${error.message}`);
    }
  });
};

export default registerPrivateChatHandlers;
