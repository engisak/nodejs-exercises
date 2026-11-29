import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

export const ROLES = ['user', 'admin'];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true, // "Ayaan@Example.com" and "ayaan@example.com" are the same user
      match: [/^\S+@\S+\.\S+$/, 'Email is not valid'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false, // never returned by queries unless asked for with .select('+password')
    },
    role: {
      type: String,
      enum: { values: ROLES, message: 'Role must be one of: user, admin' },
      default: 'user',
    },
    profilePicture: {
      type: String, // Cloudinary URL
      default: null,
    },
  },
  { timestamps: true }
);

// Hash the password before saving (only when it was set or changed).
// Mongoose 9: async hooks don't use next() — just return / throw.
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare a plain password with the stored hash
userSchema.methods.comparePassword = function (inputPassword) {
  return bcrypt.compare(inputPassword, this.password);
};

// Remove sensitive/internal fields whenever a user is sent as JSON
userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

const User = mongoose.model('User', userSchema);
export default User;
