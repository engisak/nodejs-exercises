import mongoose from 'mongoose';
import { TRANSACTION_TYPES } from '../constants/categories.js';

const transactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    // Signed: income is positive, expense is negative (e.g. -50). Summing amounts gives the balance.
    amount: { type: Number, required: true },
    type: { type: String, enum: TRANSACTION_TYPES, required: true },
    category: { type: String, required: true, trim: true },
    date: { type: Date, required: true, default: Date.now },
    note: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true, versionKey: false }
);

// Most queries are "this user's transactions, newest first, maybe within a month"
transactionSchema.index({ user: 1, date: -1 });

// The sign always follows the type, whatever the client sent (50 or -50)
transactionSchema.pre('validate', function () {
  if (typeof this.amount === 'number' && this.type) {
    const abs = Math.abs(this.amount);
    this.amount = this.type === 'expense' ? -abs : abs;
  }
});

export default mongoose.model('Transaction', transactionSchema);
