import mongoose from 'mongoose';
import { jsonOptions } from './toJSON.js';

export const CLAIM_STATUSES = ['pending', 'approved', 'rejected', 'withdrawn', 'cancelled', 'recovered'];
export const ACTIVE_CLAIM_STATUSES = ['pending', 'approved'];

const { ObjectId } = mongoose.Schema.Types;

const claimSchema = new mongoose.Schema(
  {
    report: { type: ObjectId, ref: 'Report', required: true },
    claimant: { type: ObjectId, ref: 'User', required: true },
    // Copied from report.owner so authorisation checks never need a lookup.
    finder: { type: ObjectId, ref: 'User', required: true },
    lostReport: { type: ObjectId, ref: 'Report', default: null },
    message: { type: String, trim: true, maxlength: 500, default: '' },
    // Private proof of ownership: only ever returned to the claimant and the finder.
    evidence: { type: String, required: true, trim: true, minlength: 20, maxlength: 2000 },
    status: { type: String, enum: CLAIM_STATUSES, default: 'pending' },
    // Mirrors status ∈ ACTIVE_CLAIM_STATUSES. Partial indexes cannot filter on $in,
    // so this flag is what the one-active-claim-per-person index keys on.
    active: { type: Boolean, default: true },
    reviewNote: { type: String, trim: true, maxlength: 500, default: null },
    decidedAt: { type: Date, default: null },
    recoveredAt: { type: Date, default: null },
  },
  { timestamps: true, toJSON: jsonOptions(['active']) },
);

claimSchema.index(
  { report: 1, claimant: 1 },
  { unique: true, partialFilterExpression: { active: true }, name: 'one_active_claim_per_person' },
);
claimSchema.index(
  { report: 1 },
  { unique: true, partialFilterExpression: { status: 'approved' }, name: 'one_approved_claim_per_report' },
);
claimSchema.index({ finder: 1, status: 1, createdAt: -1 });
claimSchema.index({ claimant: 1, status: 1, createdAt: -1 });

export const Claim = mongoose.model('Claim', claimSchema);
