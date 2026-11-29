import User from '../models/User.js';
import { generateToken } from '../utils/generateToken.js';
import { httpError } from '../utils/httpError.js';

// POST /auth/register
export const register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body ?? {};

    // Letting clients pick their own role means anyone can become admin.
    // It is only allowed when ALLOW_ROLE_ON_REGISTER=true (e.g. for local testing).
    const allowRole = process.env.ALLOW_ROLE_ON_REGISTER === 'true';
    if (role !== undefined && !allowRole) {
      throw httpError(403, 'Role cannot be set during registration');
    }

    const exists = await User.findOne({ email: String(email ?? '').toLowerCase().trim() });
    if (exists) throw httpError(409, 'Email already in use');

    const user = await User.create({ name, email, password, ...(allowRole && { role }) });

    res.status(201).json({ token: generateToken(user._id), user });
  } catch (err) {
    next(err);
  }
};

// POST /auth/login
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body ?? {};
    if (!email || !password) throw httpError(400, 'Email and password are required');

    // password has select:false in the schema, so ask for it explicitly
    const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');

    // Same message for "no such email" and "wrong password" so attackers can't tell which emails exist
    if (!user || !(await user.comparePassword(String(password)))) {
      throw httpError(401, 'Invalid email or password');
    }

    res.json({ token: generateToken(user._id), user });
  } catch (err) {
    next(err);
  }
};

// GET /auth/profile  (protect runs first and sets req.user)
export const getProfile = (req, res) => {
  res.json(req.user);
};
