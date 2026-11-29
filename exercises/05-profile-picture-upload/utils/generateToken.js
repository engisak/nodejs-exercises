import jwt from 'jsonwebtoken';

// Only the user id goes into the token — never passwords or other secrets
export const generateToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
