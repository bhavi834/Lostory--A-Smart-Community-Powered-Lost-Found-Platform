import mongoose from 'mongoose';
import { jsonOptions } from './toJSON.js';

export const REPORT_TYPES = ['lost', 'found'];
export const CATEGORIES = [
  'electronics',
  'wallet',
  'keys',
  'bag',
  'documents',
  'jewellery',
  'clothing',
  'accessories',
  'pet',
  'other',
];
export const COLORS = [
  'black',
  'white',
  'grey',
  'silver',
  'gold',
  'red',
  'orange',
  'yellow',
  'green',
  'blue',
  'purple',
  'pink',
  'brown',
  'beige',
  'multicolour',
];
export const REPORT_STATUSES = ['open', 'claim_approved', 'recovered', 'closed'];
export const MAX_PHOTOS = 4;

const photoSchema = new mongoose.Schema(
  { filename: { type: String, required: true } },
  { toJSON: jsonOptions(['filename']) },
);
photoSchema.virtual('url').get(function photoUrl() {
  return `/uploads/${this.filename}`;
});

const reportSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: REPORT_TYPES, required: true },
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    description: { type: String, required: true, trim: true, minlength: 10, maxlength: 2000 },
    category: { type: String, enum: CATEGORIES, required: true },
    color: { type: String, enum: COLORS, default: null },
    location: {
      area: { type: String, required: true, trim: true, maxlength: 160 },
      city: { type: String, required: true, trim: true, maxlength: 80 },
    },
    eventDate: { type: Date, required: true },
    photos: {
      type: [photoSchema],
      validate: {
        validator: (photos) => photos.length <= MAX_PHOTOS,
        message: `A report can have at most ${MAX_PHOTOS} photos`,
      },
    },
    status: { type: String, enum: REPORT_STATUSES, default: 'open' },
    recoveredAt: { type: Date, default: null },
    // Client-chosen key that makes creation safe to retry; see createReport.
    idempotencyKey: { type: String, default: undefined, select: false },
  },
  { timestamps: true, toJSON: jsonOptions(['idempotencyKey']) },
);

reportSchema.index({ status: 1, type: 1, category: 1, eventDate: -1 });
reportSchema.index({ owner: 1, createdAt: -1 });
reportSchema.index(
  { owner: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } }, name: 'one_report_per_idempotency_key' },
);
// Lets the photo route find the report a file belongs to.
reportSchema.index({ 'photos.filename': 1 });
// Serves the default browse query (open reports, newest first) without an in-memory sort.
reportSchema.index({ status: 1, createdAt: -1, _id: -1 });
reportSchema.index(
  { title: 'text', description: 'text', 'location.area': 'text', 'location.city': 'text' },
  { weights: { title: 3 }, name: 'report_text_search' },
);

export const Report = mongoose.model('Report', reportSchema);
