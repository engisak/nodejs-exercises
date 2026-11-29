import Category from '../models/Category.js';
import { DEFAULT_CATEGORIES } from '../constants/categories.js';
import { httpError } from './httpError.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Make sure the category exists for this type (predefined or the user's own) and
// return its canonical spelling, so "food" is stored as "Food".
export const resolveCategory = async (userId, type, name) => {
  const wanted = name.trim().toLowerCase();

  const predefined = DEFAULT_CATEGORIES[type].find((c) => c.toLowerCase() === wanted);
  if (predefined) return predefined;

  const custom = await Category.findOne({
    user: userId,
    type,
    name: { $regex: `^${escapeRegex(name.trim())}$`, $options: 'i' },
  });
  if (custom) return custom.name;

  throw httpError(
    400,
    `Unknown ${type} category "${name}". Use GET /categories to see the options or create one with POST /categories`
  );
};
