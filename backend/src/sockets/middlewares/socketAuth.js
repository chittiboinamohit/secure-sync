import jwt from 'jsonwebtoken';
import logger from '../../utils/logger.js';
import admin from '../../config/firebaseAdmin.js';
import User from '../../models/User.js';

export const socketAuth = async (socket, next) => {
  try {
    // Read JWT token passed during socket client connection setup
    const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.split(' ')[1];

    if (!token) {
      logger.warn(`Unauthenticated socket connection rejected: ${socket.id}`);
      return next(new Error('Authentication failed. Token missing.'));
    }

    // 1. Try verifying as legacy JWT first
    let decoded;
    let isLegacy = false;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET || 'super_secret');
      isLegacy = true;
      socket.user = { id: decoded.id };
      logger.debug(`Socket connection pre-authorized via JWT: ${socket.id} (User: ${decoded.id})`);
      return next();
    } catch (err) {
      // Not a valid legacy JWT, continue to Firebase verification
    }

    if (!isLegacy) {
      // 2. Verify as Firebase ID token
      try {
        const decodedToken = await admin.auth().verifyIdToken(token);
        
        let user = await User.findOne({
          $or: [
            { firebaseUid: decodedToken.uid },
            { email: decodedToken.email },
          ]
        });

        if (!user && decodedToken.email) {
          const emailPrefix = decodedToken.email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
          const randomSuffix = Math.floor(1000 + Math.random() * 9000);
          user = await User.create({
            name:        decodedToken.name || emailPrefix,
            username:    `${emailPrefix}${randomSuffix}`,
            email:       decodedToken.email,
            firebaseUid: decodedToken.uid,
            password:    `firebase_${decodedToken.uid}`,
          });
        }

        if (!user) {
          return next(new Error('Authentication failed. User not found.'));
        }

        socket.user = { id: user._id.toString() };
        logger.debug(`Socket connection pre-authorized via Firebase: ${socket.id} (User: ${user._id})`);
        next();
      } catch (err) {
        logger.error(`Socket Firebase validation failed: ${err.message}`);
        return next(new Error('Authentication failed. Token invalid or expired.'));
      }
    }
  } catch (error) {
    logger.error(`Socket auth validation failed: ${error.message}`);
    return next(new Error('Authentication failed. Token invalid or expired.'));
  }
};

export default socketAuth;
