// ============================================================
// authMiddleware.js — Firebase ID Token Verification
// SyncSpace Chat App | Senior MERN Dev Setup
// ============================================================
//
// This middleware verifies Firebase ID tokens sent in the
// Authorization: Bearer <token> header.
//
// To use firebase-admin on the backend:
//   npm install firebase-admin
//
// Then create backend/src/config/firebaseAdmin.js (see below).
//
// FALLBACK: If you want to keep using your JWT approach
// (e.g. you generate your own JWTs from the backend),
// the original JWT version is included below as an alternative.
// ============================================================

import User from '../models/User.js';
import admin from '../config/firebaseAdmin.js';
import jwt from 'jsonwebtoken';

/**
 * Middleware: Protects routes by verifying Firebase ID tokens or legacy JWT tokens.
 *
 * Expects header: Authorization: Bearer <token>
 * Attaches req.user = MongoDB User document on success.
 */
export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        message: 'Access denied. No authentication token provided.',
      });
    }

    const idToken = authHeader.split(' ')[1];

    let user;
    let firebaseUid;
    let decodedToken;
    let isLegacyJwt = false;

    // Try verifying as legacy JWT first (useful for local mockup/bypass)
    try {
      const decoded = jwt.verify(idToken, process.env.JWT_SECRET || 'super_secret');
      isLegacyJwt = true;
      user = await User.findById(decoded.id).select('-password');
      if (user) {
        firebaseUid = user.firebaseUid || `mock_uid_${user._id}`;
      }
    } catch (jwtErr) {
      // Not a valid legacy JWT, proceed to Firebase Admin validation
    }

    if (!isLegacyJwt) {
      // 1. Verify the Firebase ID token cryptographically
      try {
        decodedToken = await admin.auth().verifyIdToken(idToken);
        firebaseUid = decodedToken.uid;
      } catch (err) {
        console.error('[authMiddleware] Token verification failed:', err.message);
        return res.status(401).json({
          message: 'Unauthorized. Invalid or expired token.',
        });
      }

      // 2. Find matching user in MongoDB by Firebase UID or email
      //    Users are created during registration (AuthContext register function)
      user = await User.findOne({
        $or: [
          { firebaseUid: decodedToken.uid },
          { email: decodedToken.email },
        ]
      }).select('-password');

      // 3. Auto-provision: if user registered via Firebase but MongoDB
      //    sync failed during registration, create the user now
      if (!user && decodedToken.email) {
        const emailPrefix = decodedToken.email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
        const randomSuffix = Math.floor(1000 + Math.random() * 9000);
        user = await User.create({
          name:        decodedToken.name || emailPrefix,
          username:    `${emailPrefix}${randomSuffix}`,
          email:       decodedToken.email,
          firebaseUid: decodedToken.uid,
          password:    `firebase_${decodedToken.uid}`, // placeholder — not used for login
        });
        console.log(`[authMiddleware] Auto-provisioned MongoDB user for ${decodedToken.email}`);
      }
    }

    if (!user) {
      return res.status(401).json({
        message: 'Unauthorized. User not found.',
      });
    }

    // 4. Attach user to request for downstream controllers
    req.user     = user;
    req.firebaseUid = firebaseUid;

    next();
  } catch (error) {
    console.error('[authMiddleware] Unexpected error:', error);
    return res.status(500).json({
      message: 'Server Error during authentication.',
    });
  }
};

export default protect;
