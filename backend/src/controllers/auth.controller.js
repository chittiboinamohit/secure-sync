import authService from '../services/auth.service.js';

export const register = async (req, res, next) => {
  try {
    const { username, email, password } = req.body;
    
    // Quick validation before calling service
    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Please provide username, email, and password' });
    }

    const data = await authService.registerUser(username, email, password);
    return res.status(201).json({
      message: 'User registered successfully',
      ...data,
    });
  } catch (error) {
    next(error); // Delegated to global error handler middleware
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide email and password' });
    }

    const data = await authService.loginUser(email, password);
    return res.status(200).json({
      message: 'Login successful',
      ...data,
    });
  } catch (error) {
    next(error);
  }
};

export const getProfile = async (req, res, next) => {
  try {
    // req.user is set by the auth middleware
    const user = await authService.getUserById(req.user.id);
    return res.status(200).json({ user });
  } catch (error) {
    next(error);
  }
};

export default { register, login, getProfile };
