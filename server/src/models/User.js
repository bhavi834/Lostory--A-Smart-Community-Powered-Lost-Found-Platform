import mongoose from 'mongoose';
import { jsonOptions } from './toJSON.js';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      unique: true,
    },
    passwordHash: { type: String, required: true, select: false },
    bio: { type: String, trim: true, maxlength: 280, default: '' },
    location: { type: String, trim: true, maxlength: 100, default: '' },
  },
  { timestamps: true, toJSON: jsonOptions(['passwordHash']) },
);

export const User = mongoose.model('User', userSchema);
