import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';
import { Report } from '../src/models/Report.js';

/** Every stage name in a winning plan, e.g. ['LIMIT', 'FETCH', 'IXSCAN']. */
function planStages(plan) {
  const stages = [];
  const walk = (node) => {
    if (!node || typeof node !== 'object') return;
    if (node.stage) stages.push(node.stage);
    Object.values(node).forEach(walk);
  };
  walk(plan);
  return stages;
}

describe('report indexes', () => {
  it('serves the default browse query from an index instead of sorting in memory', async () => {
    const owner = new mongoose.Types.ObjectId();
    await Report.insertMany(
      Array.from({ length: 50 }, (_, i) => ({
        owner,
        type: i % 2 ? 'lost' : 'found',
        title: `Item ${i}`,
        description: `Synthetic report number ${i}`,
        category: 'other',
        location: { area: 'Central Library', city: 'Pune' },
        eventDate: new Date('2026-12-01'),
        status: i % 3 ? 'open' : 'recovered',
      })),
    );

    // Same filter and order as GET /api/reports with its defaults.
    const explained = await Report.find({ status: 'open' })
      .sort({ createdAt: -1, _id: -1 })
      .limit(12)
      .explain('executionStats');
    const { queryPlanner, executionStats } = Array.isArray(explained) ? explained[0] : explained;

    expect(planStages(queryPlanner.winningPlan)).not.toContain('SORT');
    expect(executionStats.totalDocsExamined).toBe(12);
  });
});
