import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

/**
 * Creates a standalone socket client instance.
 * Note: For application-wide state synchronization, prefer consuming the useSocket Context hook.
 */
export const createSocketConnection = (token) => {
  return io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket'],
    autoConnect: false, // Allows calling socket.connect() explicitly when ready
  });
};

export default createSocketConnection;
