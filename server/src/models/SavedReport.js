import mongoose from 'mongoose';
import { jsonOptions } from './toJSON.js';

const savedReportSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    report: { type: mongoose.Schema.Types.ObjectId, ref: 'Report', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, toJSON: jsonOptions() },
);

// One bookmark per user and report; concurrent saves collapse into one document.
savedReportSchema.index({ user: 1, report: 1 }, { unique: true });
savedReportSchema.index({ user: 1, createdAt: -1, _id: -1 });
// Lets deleting a report remove its bookmarks without a collection scan.
savedReportSchema.index({ report: 1 });

export const SavedReport = mongoose.model('SavedReport', savedReportSchema);
