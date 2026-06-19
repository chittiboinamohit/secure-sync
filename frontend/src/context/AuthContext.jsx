// ============================================================
// AuthContext.jsx — Firebase + JWT Hybrid Auth Context
// SyncSpace Chat App | Senior MERN Dev Setup
// ============================================================
//
// Architecture decision:
//   Firebase handles identity (login / register / session).
//   Your Express backend still handles app-specific data
//   (profile, documents, messages) via JWT issued from Firebase
//   ID tokens passed as Bearer headers.
//
// Flow:
//   1. User logs in via Firebase Auth.
//   2. Firebase returns a signed ID token.
//   3. That token is sent as "Authorization: Bearer <token>"
//      to your Express API for protected routes.
//   4. Backend verifies the token using firebase-admin SDK.
// ============================================================

import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
} from 'firebase/auth';
import axios from 'axios';
import { auth } from '../config/firebase.js';

const AuthContext = createContext(null);

const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5002/api';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);       // Firebase or Mock user object
  const [token, setToken] = useState('');        // Firebase ID token or Mock JWT
  const [loading, setLoading] = useState(true);  // Auth state still resolving

  const isMockMode = !import.meta.env.VITE_FIREBASE_API_KEY || 
                     import.meta.env.VITE_FIREBASE_API_KEY === 'your_firebase_api_key_here' || 
                     import.meta.env.VITE_USE_MOCK_AUTH === 'true';

  // ------------------------------------------------------------------
  // Auth state observer/initializer.
  // ------------------------------------------------------------------
  useEffect(() => {
    if (isMockMode) {
      const bootstrapMockSession = async () => {
        const localToken = localStorage.getItem('token');
        if (!localToken) {
          setLoading(false);
          return;
        }
        try {
          // Verify with local Express backend
          axios.defaults.headers.common['Authorization'] = `Bearer ${localToken}`;
          const response = await axios.get(`${API_URL}/auth/profile`);
          const dbUser = response.data.user;
          setUser({
            uid: dbUser.id || dbUser._id,
            _id: dbUser.id || dbUser._id,
            displayName: dbUser.name,
            email: dbUser.email,
            photoURL: dbUser.avatar || null,
            username: dbUser.username,
          });
          setToken(localToken);
        } catch (error) {
          console.error('[MockAuth] Failed to restore mock session:', error);
          localStorage.removeItem('token');
          setUser(null);
          setToken('');
          delete axios.defaults.headers.common['Authorization'];
        } finally {
          setLoading(false);
        }
      };
      bootstrapMockSession();
    } else {
      const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        if (firebaseUser) {
          try {
            // Get the latest ID token (auto-refreshed by Firebase SDK)
            const idToken = await firebaseUser.getIdToken();

            setUser(firebaseUser);
            setToken(idToken);

            // Attach to all outgoing Axios requests globally
            axios.defaults.headers.common['Authorization'] = `Bearer ${idToken}`;
          } catch (err) {
            console.error('[AuthContext] Failed to get ID token:', err);
            setUser(null);
            setToken('');
          }
        } else {
          // Logged out — clear everything
          setUser(null);
          setToken('');
          delete axios.defaults.headers.common['Authorization'];
        }

        setLoading(false);
      });

      // Cleanup Firebase listener on unmount
      return unsubscribe;
    }
  }, [isMockMode]);

  // ------------------------------------------------------------------
  // login — Firebase Email/Password or Legacy JWT
  // ------------------------------------------------------------------
  const login = async (email, password) => {
    setLoading(true);
    try {
      if (isMockMode) {
        const response = await axios.post(`${API_URL}/auth/login`, { email, password });
        const { user: userProfile, token: userToken } = response.data;

        localStorage.setItem('token', userToken);
        axios.defaults.headers.common['Authorization'] = `Bearer ${userToken}`;

        setToken(userToken);
        setUser({
          uid: userProfile.id || userProfile._id,
          _id: userProfile.id || userProfile._id,
          displayName: userProfile.name,
          email: userProfile.email,
          photoURL: userProfile.avatar || null,
          username: userProfile.username,
        });

        return userProfile;
      } else {
        const result = await signInWithEmailAndPassword(auth, email, password);
        const idToken = await result.user.getIdToken();

        axios.defaults.headers.common['Authorization'] = `Bearer ${idToken}`;
        setUser(result.user);
        setToken(idToken);

        return result.user;
      }
    } catch (err) {
      if (isMockMode) {
        throw err.response?.data?.message || 'Login operation failed';
      } else {
        // Translate Firebase error codes into human-readable messages
        throw translateFirebaseError(err.code);
      }
    } finally {
      setLoading(false);
    }
  };

  // ------------------------------------------------------------------
  // register — Firebase or Local JWT signup
  // ------------------------------------------------------------------
  const register = async (username, email, password) => {
    setLoading(true);
    try {
      if (isMockMode) {
        const response = await axios.post(`${API_URL}/auth/register`, { name: username, username, email, password });
        const { user: userProfile, token: userToken } = response.data;

        localStorage.setItem('token', userToken);
        axios.defaults.headers.common['Authorization'] = `Bearer ${userToken}`;

        setToken(userToken);
        setUser({
          uid: userProfile.id || userProfile._id,
          _id: userProfile.id || userProfile._id,
          displayName: userProfile.name,
          email: userProfile.email,
          photoURL: userProfile.avatar || null,
          username: userProfile.username,
        });

        return userProfile;
      } else {
        // 1. Create Firebase Auth account
        const result = await createUserWithEmailAndPassword(auth, email, password);

        // 2. Set display name in Firebase profile
        await updateProfile(result.user, { displayName: username });

        // 3. Get Firebase ID token
        const idToken = await result.user.getIdToken();
        axios.defaults.headers.common['Authorization'] = `Bearer ${idToken}`;

        // 4. Sync user to MongoDB via your Express API
        try {
          await axios.post(`${API_URL}/auth/register`, {
            name: username,
            username,
            email,
            firebaseUid: result.user.uid,
          });
        } catch (apiErr) {
          console.warn('[AuthContext] Backend sync failed:', apiErr?.response?.data?.message);
        }

        setUser(result.user);
        setToken(idToken);

        return result.user;
      }
    } catch (err) {
      if (isMockMode) {
        throw err.response?.data?.message || 'Registration failed';
      } else {
        throw translateFirebaseError(err.code);
      }
    } finally {
      setLoading(false);
    }
  };

  // ------------------------------------------------------------------
  // logout — Sign out + clear local state
  // ------------------------------------------------------------------
  const logout = async () => {
    try {
      if (isMockMode) {
        localStorage.removeItem('token');
      } else {
        await signOut(auth);
      }
    } catch (err) {
      console.error('[AuthContext] Logout error:', err);
    } finally {
      setUser(null);
      setToken('');
      delete axios.defaults.headers.common['Authorization'];
    }
  };

  // ------------------------------------------------------------------
  // Provide a stable user profile shape compatible with the rest
  // of the app (DashboardPage, WorkspacePage, SocketContext, etc.)
  // ------------------------------------------------------------------
  const userProfile = user
    ? {
        _id:         user.uid || user._id,
        id:          user.uid || user._id,
        name:        user.displayName || user.name || user.email?.split('@')[0] || 'User',
        username:    user.username || user.displayName || user.email?.split('@')[0] || 'user',
        email:       user.email,
        avatar:      user.photoURL || user.avatar || null,
        firebaseUid: user.uid && !isMockMode ? user.uid : null,
      }
    : null;

  return (
    <AuthContext.Provider
      value={{
        user: userProfile,  // normalized user for UI components
        rawUser: user,      // raw Firebase user (for advanced use)
        token,
        loading,
        login,
        register,
        logout,
      }}
    >
      {/* Render children only once auth state is resolved */}
      {!loading && children}
    </AuthContext.Provider>
  );
};

// ------------------------------------------------------------------
// useAuth hook — consume auth context in any component
// ------------------------------------------------------------------
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('[useAuth] Must be used inside an <AuthProvider>. Check your component tree.');
  }
  return context;
};

// ------------------------------------------------------------------
// translateFirebaseError — convert Firebase error codes to
// user-friendly messages instead of raw "auth/..." codes
// ------------------------------------------------------------------
function translateFirebaseError(code) {
  const map = {
    'auth/invalid-email':            'Please enter a valid email address.',
    'auth/user-disabled':            'This account has been disabled.',
    'auth/user-not-found':           'No account found with this email.',
    'auth/wrong-password':           'Incorrect password. Please try again.',
    'auth/email-already-in-use':     'An account with this email already exists.',
    'auth/weak-password':            'Password must be at least 6 characters.',
    'auth/too-many-requests':        'Too many attempts. Please wait a moment and try again.',
    'auth/network-request-failed':   'Network error. Check your internet connection.',
    'auth/api-key-not-valid':        'Firebase is misconfigured. Check your .env file and restart Vite.',
    'auth/operation-not-allowed':    'Email/Password sign-in is not enabled. Enable it in Firebase Console → Authentication → Sign-in method.',
    'auth/invalid-credential':       'Invalid email or password.',
  };
  return map[code] || `Authentication error: ${code}`;
}

export default AuthContext;
