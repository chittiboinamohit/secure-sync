import { Server } from 'socket.io';
import { createClient } from 'redis';
import { createAdapter } from '@socket.io/redis-adapter';
import logger from '../utils/logger.js';

let io = null;

export const initSocket = async (server) => {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || '*',
      methods: ['GET', 'POST'],
      credentials: true
    },
    pingTimeout: 60000, // Safeguards against disconnects during temporary browser sleep
  });

  // Optional horizontal scaling with Redis Pub/Sub adapter
  if (process.env.REDIS_HOST) {
    try {
      const pubClient = createClient({ 
        url: `redis://${process.env.REDIS_HOST}:${process.env.REDIS_PORT || 6379}` 
      });
      const subClient = pubClient.duplicate();

      await Promise.all([pubClient.connect(), subClient.connect()]);
      io.adapter(createAdapter(pubClient, subClient));
      logger.info('Socket.IO Redis Adapter linked successfully for horizontal scaling');
    } catch (err) {
      logger.error(`Socket.IO Redis Adapter connection failed: ${err.message}. Reverting to standalone mode.`);
    }
  } else {
    logger.info('Socket.IO initialized in standalone mode');
  }

  return io;
};

export const getIO = () => {
  if (!io) {
    throw new Error('Socket.IO is not initialized! Call initSocket first.');
  }
  return io;
};
export default { initSocket, getIO };
