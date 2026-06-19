// ============================================================
// SocketContext.jsx — Real-time Socket.IO Connection Manager
// SyncSpace Chat App | Senior MERN Dev Setup
// ============================================================
//
// Uses the Firebase ID token (JWT) from AuthContext to
// authenticate the socket handshake with the Express backend.
// Socket only opens when a valid user + token exist.
// ============================================================

import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext.jsx';

const SocketContext = createContext(null);

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5002';

export const SocketProvider = ({ children }) => {
  const { token, user } = useAuth();
  const [socket, setSocket]       = useState(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    // Only open a socket if the user is authenticated and we have a token
    if (!token || !user) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
        setConnected(false);
      }
      return;
    }

    // Initialize socket connection with Firebase ID token in auth payload
    const socketInstance = io(SOCKET_URL, {
      auth: { token },              // Backend socketAuth middleware reads this
      transports: ['websocket'],    // Skip polling — direct WebSocket only
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });

    socketInstance.on('connect', () => {
      console.log('[Socket] Connected:', socketInstance.id);
      setConnected(true);
    });

    socketInstance.on('disconnect', (reason) => {
      console.log('[Socket] Disconnected:', reason);
      setConnected(false);
    });

    socketInstance.on('connect_error', (err) => {
      console.error('[Socket] Connection error:', err.message);
      setConnected(false);
    });

    setSocket(socketInstance);

    // Cleanup: disconnect on unmount or when token/user changes
    return () => {
      socketInstance.disconnect();
    };
  }, [token, user]);

  return (
    <SocketContext.Provider value={{ socket, connected }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('[useSocket] Must be used inside a <SocketProvider>. Check your component tree.');
  }
  return context;
};

export default SocketContext;
