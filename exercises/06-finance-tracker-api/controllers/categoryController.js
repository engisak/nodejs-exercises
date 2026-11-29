import Category from '../models/Category.js';
import Transaction from '../models/Transaction.js';
import { DEFAULT_CATEGORIES } from '../constants/categories.js';
import { httpError } from '../utils/httpError.js';

// GET /categories  -> predefined + the user's custom categories, grouped by type
export const getCategories = async (req, res) => {
  const custom = await Category.find({ user: req.user._id }).sort({ name: 1 });

  const build = (type) => [
    ...DEFAULT_CATEGORIES[type].map((name) => ({ name, type, custom: false })),
    ...custom.filter((c) => c.type === type).map((c) => ({ _id: c._id, name: c.name, type, custom: true })),
  ];

  res.json({ success: true, data: { income: build('income'), expense: build('expense') } });
};

// POST /categories  (custom category)
export const createCategory = async (req, res) => {
  const { name, type } = req.body;

  if (DEFAULT_CATEGORIES[type].some((c) => c.toLowerCase() === name.toLowerCase())) {
    throw httpError(409, `"${name}" is already a predefined ${type} category`);
  }

  try {
    const category = await Category.create({ user: req.user._id, name, type });
    res.status(201).json({ success: true, data: category });
  } catch (err) {
    if (err.code === 11000) throw httpError(409, `You already have a ${type} category called "${name}"`);
    throw err;
  }
};

// DELETE /categories/:id  (custom only, and only if no transaction uses it)
export const deleteCategory = async (req, res) => {
  const category = await Category.findOne({ _id: req.params.id, user: req.user._id });
  if (!category) throw httpError(404, 'Category not found');

  const inUse = await Transaction.exists({ user: req.user._id, type: category.type, category: category.name });
  if (inUse) throw httpError(409, 'Category is used by transactions. Change or delete those first.');

  await category.deleteOne();
  res.json({ success: true, message: 'Category deleted' });
};
