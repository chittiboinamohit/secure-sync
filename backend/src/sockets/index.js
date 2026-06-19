import socketAuth from './middlewares/socketAuth.js';
import { SOCKET_EVENTS } from '../constants/socketEvents.js';
import registerCollabHandlers from './handlers/collab.handler.js';
import registerPresenceHandlers from './handlers/presence.handler.js';
import registerChatHandlers from './handlers/chat.handler.js';
import registerPrivateChatHandlers from './handlers/privateChat.handler.js';
import User from '../models/User.js';
import logger from '../utils/logger.js';

export const registerSocketServer = (io) => {
  // Enforce JWT handshake authentication check
  io.use(socketAuth);

  // Setup connection event listener
  io.on(SOCKET_EVENTS.CONNECTION, async (socket) => {
    logger.info(`Socket connection established: ${socket.id} (User ID: ${socket.user.id})`);

    // Subscribe user socket to their individual push-notification channel on connection
    socket.join(`user:${socket.user.id}`);
    logger.debug(`User ${socket.user.id} registered to private user notification room`);

    try {
      // 1. Mark user as online in database
      await User.findByIdAndUpdate(socket.user.id, { isOnline: true });
      
      // 2. Broadcast online status to all other active sockets
      socket.broadcast.emit('user-presence-change', {
        userId: socket.user.id,
        isOnline: true
      });
      logger.debug(`Presence Broadcast: User ${socket.user.id} is ONLINE`);
    } catch (err) {
      logger.error(`Failed to update socket online state: ${err.message}`);
    }

    // Initialize domain-specific event handlers
    registerCollabHandlers(io, socket);
    registerPresenceHandlers(io, socket);
    registerChatHandlers(io, socket);
    registerPrivateChatHandlers(io, socket);

    // Track disconnection
    socket.on(SOCKET_EVENTS.DISCONNECT, async (reason) => {
      logger.info(`Socket client disconnected: ${socket.id}. Reason: ${reason}`);
      
      try {
        const lastSeenDate = new Date();
        // 1. Mark user as offline in database
        await User.findByIdAndUpdate(socket.user.id, {
          isOnline: false,
          lastSeen: lastSeenDate
        });
        
        // 2. Broadcast offline status to all other active sockets
        socket.broadcast.emit('user-presence-change', {
          userId: socket.user.id,
          isOnline: false,
          lastSeen: lastSeenDate
        });
        logger.debug(`Presence Broadcast: User ${socket.user.id} is OFFLINE`);
      } catch (err) {
        logger.error(`Failed to update socket offline state: ${err.message}`);
      }
    });
  });
};

export default registerSocketServer;
