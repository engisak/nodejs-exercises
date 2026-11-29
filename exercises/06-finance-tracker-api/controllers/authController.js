import User from '../models/User.js';
import { generateToken } from '../utils/generateToken.js';
import { httpError } from '../utils/httpError.js';

// Express 5 sends errors thrown in async handlers to the error handler, so no try/catch is needed.

// POST /auth/register  (body validated by registerSchema)
export const register = async (req, res) => {
  const { name, email, password } = req.body;

  if (await User.exists({ email })) throw httpError(409, 'Email already in use');

  const user = await User.create({ name, email, password });
  res.status(201).json({ success: true, token: generateToken(user._id), user });
};

// POST /auth/login  (body validated by loginSchema)
export const login = async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  // Same message for unknown email and wrong password, so emails can't be discovered
  if (!user || !(await user.comparePassword(password))) {
    throw httpError(401, 'Invalid email or password');
  }

  res.json({ success: true, token: generateToken(user._id), user });
};

// GET /auth/profile
export const getProfile = (req, res) => {
  res.json({ success: true, user: req.user });
};
