// ============================================================
// api.js — Axios HTTP Client
// SyncSpace Chat App | Senior MERN Dev Setup
// ============================================================
//
// Centralized Axios instance. The Authorization header is
// set globally in AuthContext whenever Firebase auth state
// changes. These interceptors handle token attachment and
// expired session cleanup.
// ============================================================

import axios from 'axios';
import { auth } from '../config/firebase.js';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5002/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// ------------------------------------------------------------------
// Request interceptor — always attach the freshest Firebase ID token.
// Firebase SDK auto-refreshes tokens silently every hour; calling
// getIdToken() returns the current valid token without extra round trips.
// ------------------------------------------------------------------
api.interceptors.request.use(
  async (config) => {
    const isMockMode = !import.meta.env.VITE_FIREBASE_API_KEY || 
                       import.meta.env.VITE_FIREBASE_API_KEY === 'your_firebase_api_key_here' || 
                       import.meta.env.VITE_USE_MOCK_AUTH === 'true';

    if (isMockMode) {
      const localToken = localStorage.getItem('token');
      if (localToken) {
        config.headers['Authorization'] = `Bearer ${localToken}`;
      }
    } else {
      const currentUser = auth.currentUser;
      if (currentUser) {
        try {
          // forceRefresh=false: uses cached token if still valid (< 1 hr old)
          const token = await currentUser.getIdToken(false);
          config.headers['Authorization'] = `Bearer ${token}`;
        } catch (err) {
          console.warn('[api.js] Could not get Firebase ID token:', err.message);
        }
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ------------------------------------------------------------------
// Response interceptor — catch 401s and force logout cleanly.
// ------------------------------------------------------------------
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      console.warn('[api.js] 401 Unauthorized — signing out.');
      const isMockMode = !import.meta.env.VITE_FIREBASE_API_KEY || 
                         import.meta.env.VITE_FIREBASE_API_KEY === 'your_firebase_api_key_here' || 
                         import.meta.env.VITE_USE_MOCK_AUTH === 'true';
      if (isMockMode) {
        localStorage.removeItem('token');
      } else {
        try {
          await auth.signOut();
        } catch (_) { /* ignore */ }
      }
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
