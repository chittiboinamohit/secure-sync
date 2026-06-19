import User from '../models/User.js';
import jwt from 'jsonwebtoken';

// Cryptographic token signing helper
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET || 'super_secret', {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

export const signupUser = async (req, res) => {
  try {
    const { name, username, email, password } = req.body;

    const displayName = name || username;

    // 1. Validation
    if (!displayName || !email || !password) {
      return res.status(400).json({
        message: "All fields are required (name/username, email, and password)",
      });
    }

    // 2. Check existing user
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        message: "User already exists",
      });
    }

    // 3. Extract unique username prefix from email (Schema compliance)
    const emailPrefix = email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const generatedUsername = username ? username.toLowerCase() : `${emailPrefix}${randomSuffix}`;

    // Verify username uniqueness
    const existingUsername = await User.findOne({ username: generatedUsername });
    const finalUsername = existingUsername ? `${generatedUsername}${randomSuffix}` : generatedUsername;

    // 4. Create user
    const user = await User.create({
      name: displayName,
      username: finalUsername,
      email: email.trim().toLowerCase(),
      password, // Bcrypt hashes inside User.js model automatically
    });

    // 5. Generate secure JWT token for instant login session
    const token = generateToken(user._id);

    return res.status(201).json({
      message: "User created successfully",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        username: user.username,
      },
    });
  } catch (error) {
    console.error('Registration server error:', error);
    return res.status(500).json({
      message: "Server Error",
    });
  }
};

export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Validation
    if (!email || !password) {
      return res.status(400).json({
        message: "All fields are required",
      });
    }

    // 2. Check user exists (Security: select password explicitly)
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(400).json({
        message: "Invalid credentials", // Vague message prevents profile enumeration attacks
      });
    }

    // 3. Verify password hash using Schema method
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({
        message: "Invalid credentials",
      });
    }

    // 4. Sign secure token
    const token = generateToken(user._id);

    return res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        username: user.username,
      },
    });
  } catch (error) {
    console.error('Login server error:', error);
    return res.status(500).json({
      message: "Server Error",
    });
  }
};

export const searchUsers = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || !q.trim()) {
      return res.status(200).json({ users: [] });
    }

    const searchQuery = q.trim();
    
    // Find matching users excluding the active requesting user session
    const users = await User.find({
      _id: { $ne: req.user.id },
      $or: [
        { name: { $regex: searchQuery, $options: 'i' } },
        { username: { $regex: searchQuery, $options: 'i' } },
        { email: { $regex: searchQuery, $options: 'i' } }
      ]
    }).select('_id name username email isOnline lastSeen avatar bio');

    return res.status(200).json({ users });
  } catch (error) {
    console.error('User search error:', error);
    return res.status(500).json({
      message: "Server Error during user search",
    });
  }
};
