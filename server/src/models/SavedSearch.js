import mongoose from 'mongoose';
import { jsonOptions } from './toJSON.js';
import { CATEGORIES, COLORS, REPORT_TYPES } from './Report.js';

export const MAX_SAVED_SEARCHES = 20;

const savedSearchSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, minlength: 1, maxlength: 60 },
    // The same filters the browse page accepts, so a saved search replays as a normal query.
    filters: {
      q: { type: String, trim: true, maxlength: 100 },
      type: { type: String, enum: REPORT_TYPES },
      category: { type: String, enum: CATEGORIES },
      color: { type: String, enum: COLORS },
      city: { type: String, trim: true, maxlength: 80 },
    },
  },
  { timestamps: true, toJSON: jsonOptions(['user']) },
);

savedSearchSchema.index({ user: 1, createdAt: -1, _id: -1 });
savedSearchSchema.index({ user: 1, name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

export const SavedSearch = mongoose.model('SavedSearch', savedSearchSchema);
