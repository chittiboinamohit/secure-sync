// ============================================================
// firebase.js — Firebase App Initialization
// SyncSpace Chat App | Senior MERN Dev Setup
// ============================================================
//
// This file initializes Firebase once and exports shared
// auth + firestore instances for use across the entire app.
//
// IMPORTANT: All env vars MUST be prefixed with VITE_ in
// a Vite project. process.env does NOT work here.
// ============================================================

import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// ✅ Correct: Vite exposes env vars via import.meta.env only
const firebaseConfig = {
  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId:             import.meta.env.VITE_FIREBASE_APP_ID,
};

// Check if any keys are missing or set to placeholder values
const missingOrPlaceholder = Object.entries(firebaseConfig)
  .filter(([, value]) => !value || value === 'your_firebase_api_key_here' || value.includes('_here'));

const isMockMode = missingOrPlaceholder.length > 0 || import.meta.env.VITE_USE_MOCK_AUTH === 'true';

let app = null;
let auth = null;
let db = null;

if (isMockMode) {
  console.warn('[Firebase] Running in MOCK AUTH MODE. App will bypass Firebase and use local JWT auth.');
  auth = {
    currentUser: null,
    signOut: async () => {
      console.log('[MockAuth] Signed out.');
    },
  };
} else {
  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  } catch (err) {
    console.error('[Firebase] Initialization failed. Falling back to MOCK AUTH MODE.', err);
    auth = {
      currentUser: null,
      signOut: async () => {},
    };
  }
}

export { auth, db };
export default app;
