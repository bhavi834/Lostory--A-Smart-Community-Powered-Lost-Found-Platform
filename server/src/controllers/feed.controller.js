import { Connection } from '../models/Connection.js';
import { Report } from '../models/Report.js';
import { paginate } from '../utils/pagination.js';

export async function getFeed(req, res) {
  const { page, limit } = req.validated.query;
  const connections = await Connection.find({ follower: req.user._id }).select('following');
  const { items, meta } = await paginate(
    Report,
    { owner: { $in: connections.map((connection) => connection.following) }, status: { $ne: 'closed' } },
    { page, limit, sort: { createdAt: -1, _id: -1 }, populate: { path: 'owner', select: 'name' } },
  );
  res.json({ data: items, meta });
}
