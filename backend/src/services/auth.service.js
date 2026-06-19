import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';

// Helper to sign authentication JWT tokens
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET || 'super_secret', {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

export const registerUser = async (name, username, email, password) => {
  const existingUser = await User.findOne({ $or: [{ email }, { username }] });
  if (existingUser) {
    throw new ApiError(400, 'Username or Email is already registered');
  }

  const user = await User.create({ name, username, email, password });
  
  // Exclude password in return payload
  const userResponse = user.toObject();
  delete userResponse.password;

  const token = generateToken(user._id);
  return { user: userResponse, token };
};

export const loginUser = async (email, password) => {
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password credentials');
  }

  const userResponse = user.toObject();
  delete userResponse.password;

  const token = generateToken(user._id);
  return { user: userResponse, token };
};

export const getUserById = async (id) => {
  const user = await User.findById(id);
  if (!user) {
    throw new ApiError(404, 'User session not found');
  }
  return user;
};

export default { registerUser, loginUser, getUserById };
