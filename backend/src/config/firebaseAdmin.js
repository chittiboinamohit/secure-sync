// ============================================================
// firebaseAdmin.js — Firebase Admin SDK Initialization
// SyncSpace Chat App | Senior MERN Dev Setup
// ============================================================
//
// The Admin SDK is used SERVER-SIDE ONLY to verify Firebase
// ID tokens sent from the frontend.
//
// Setup steps:
//   1. npm install firebase-admin   (inside backend/)
//   2. Go to Firebase Console
//      → Project Settings → Service Accounts
//      → Generate new private key
//      → Download the JSON file
//   3. Set FIREBASE_SERVICE_ACCOUNT_KEY in backend/.env
//      with the full JSON string (minified), or use the
//      path approach below with GOOGLE_APPLICATION_CREDENTIALS.
//
// ============================================================

import admin from 'firebase-admin';

// Guard: only initialize once (avoids duplicate app errors with nodemon)
if (!admin.apps.length) {
  try {
    // Option A: Service Account JSON stored as env var (recommended for deployment)
    if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
      const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY);
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });
    }
    // Option B: Service Account JSON file path (good for local dev)
    else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
      admin.initializeApp({
        credential: admin.credential.applicationDefault(),
      });
    }
    // Fallback: will still work if running inside Google Cloud (auto-credentials)
    else {
      admin.initializeApp();
    }

    console.log('[Firebase Admin] Initialized successfully.');
  } catch (err) {
    console.error('[Firebase Admin] Initialization failed:', err.message);
    console.error(
      'Make sure FIREBASE_SERVICE_ACCOUNT_KEY or GOOGLE_APPLICATION_CREDENTIALS ' +
      'is set in backend/.env'
    );
    process.exit(1);
  }
}

export default admin;
