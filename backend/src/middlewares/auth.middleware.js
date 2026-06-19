import jwt from 'jsonwebtoken';
import ApiError from '../utils/ApiError.js';

export const protect = async (req, res, next) => {
  try {
    let token = '';

    // Check for authorization header formatted as Bearer Token
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      throw new ApiError(401, 'Access denied. Missing authorization token.');
    }

    try {
      // Decode and verify the JWT payload
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'super_secret');
      req.user = { id: decoded.id };
      next();
    } catch (err) {
      throw new ApiError(401, 'Unauthorized. Invalid or expired token.');
    }
  } catch (error) {
    next(error);
  }
};

export default { protect };
