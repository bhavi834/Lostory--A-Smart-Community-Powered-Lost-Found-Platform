import mongoose from 'mongoose';
import { jsonOptions } from './toJSON.js';

export const NOTIFICATION_TYPES = [
  'claim_submitted',
  'claim_approved',
  'claim_rejected',
  'claim_withdrawn',
  'claim_cancelled',
  'item_recovered',
  'potential_match',
  'new_follower',
];

const { ObjectId } = mongoose.Schema.Types;

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: ObjectId, ref: 'User', required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    message: { type: String, required: true, maxlength: 500 },
    actor: { type: ObjectId, ref: 'User', default: null },
    report: { type: ObjectId, ref: 'Report', default: null },
    relatedReport: { type: ObjectId, ref: 'Report', default: null },
    claim: { type: ObjectId, ref: 'Claim', default: null },
    read: { type: Boolean, default: false },
  },
  { timestamps: true, toJSON: jsonOptions(['updatedAt']) },
);

notificationSchema.index({ recipient: 1, read: 1, createdAt: -1 });
notificationSchema.index(
  { recipient: 1, report: 1, relatedReport: 1 },
  {
    unique: true,
    partialFilterExpression: { type: 'potential_match' },
    name: 'one_match_notification_per_pair',
  },
);

export const Notification = mongoose.model('Notification', notificationSchema);
