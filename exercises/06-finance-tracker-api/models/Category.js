import mongoose from 'mongoose';
import { TRANSACTION_TYPES } from '../constants/categories.js';

// Custom categories created by a user (predefined ones live in constants/categories.js)
const categorySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, maxlength: 30 },
    type: { type: String, enum: TRANSACTION_TYPES, required: true },
  },
  { timestamps: true, versionKey: false }
);

// A user can't have "Coffee" and "coffee" twice for the same type
categorySchema.index(
  { user: 1, type: 1, name: 1 },
  { unique: true, collation: { locale: 'en', strength: 2 } }
);

export default mongoose.model('Category', categorySchema);
