import { Claim } from '../models/Claim.js';
import { Connection } from '../models/Connection.js';
import { Notification } from '../models/Notification.js';
import { Report } from '../models/Report.js';
import { User } from '../models/User.js';
import { notify } from '../services/notification.service.js';
import { AppError } from '../utils/AppError.js';
import { paginate } from '../utils/pagination.js';

export async function getProfile(req, res) {
  const user = await User.findById(req.validated.params.id);
  if (!user) throw AppError.notFound('User');

  const viewerId = req.user?.id;
  const isOwnProfile = viewerId === user.id;
  // Closed reports are private, so other people's view of the count leaves them out.
  const reportFilter = isOwnProfile ? { owner: user._id } : { owner: user._id, status: { $ne: 'closed' } };
  const [reports, recovered, followers, following, isFollowing] = await Promise.all([
    Report.countDocuments(reportFilter),
    Report.countDocuments({ owner: user._id, status: 'recovered' }),
    Connection.countDocuments({ following: user._id }),
    Connection.countDocuments({ follower: user._id }),
    viewerId && viewerId !== user.id
      ? Connection.exists({ follower: viewerId, following: user._id })
      : false,
  ]);
  res.json({
    data: {
      id: user.id,
      name: user.name,
      bio: user.bio,
      location: user.location,
      createdAt: user.createdAt,
      stats: { reports, recovered, followers, following },
      isFollowing: Boolean(isFollowing),
    },
  });
}

export async function updateProfile(req, res) {
  const user = await User.findByIdAndUpdate(req.user._id, req.validated.body, {
    returnDocument: 'after',
    runValidators: true,
  });
  res.json({ data: { user } });
}

export async function followUser(req, res) {
  const following = await User.findById(req.validated.params.id).select('name');
  if (!following) throw AppError.notFound('User');
  if (following.id === req.user.id) {
    throw AppError.validation('You cannot follow yourself', [
      { path: 'params.id', message: 'You cannot follow yourself' },
    ]);
  }

  let inserted = false;
  try {
    await Connection.create({ follower: req.user._id, following: following._id });
    inserted = true;
  } catch (error) {
    if (error.code !== 11000) throw error;
  }

  if (inserted) {
    await notify({
      recipient: following._id,
      actor: req.user._id,
      type: 'new_follower',
      message: `${req.user.name} started following you.`,
    });
  }
  res.status(inserted ? 201 : 200).json({ data: { following: true } });
}

export async function unfollowUser(req, res) {
  await Connection.deleteOne({ follower: req.user._id, following: req.validated.params.id });
  res.status(204).end();
}

async function listConnections(req, res, side) {
  const user = await User.exists({ _id: req.validated.params.id });
  if (!user) throw AppError.notFound('User');
  const { page, limit } = req.validated.query;
  const otherSide = side === 'following' ? 'follower' : 'following';
  const { items, meta } = await paginate(
    Connection,
    { [side]: req.validated.params.id },
    { page, limit, sort: { createdAt: -1, _id: -1 }, populate: { path: otherSide, select: 'name' } },
  );
  res.json({
    data: items.filter((item) => item[otherSide]).map((item) => ({ id: item[otherSide].id, name: item[otherSide].name })),
    meta,
  });
}

export const listFollowers = (req, res) => listConnections(req, res, 'following');
export const listFollowing = (req, res) => listConnections(req, res, 'follower');

export async function getDashboard(req, res) {
  const id = req.user._id;
  const [open, claimApproved, recovered, closed, claimsToReview, myActiveClaims, unreadNotifications, followers, following] =
    await Promise.all([
      Report.countDocuments({ owner: id, status: 'open' }),
      Report.countDocuments({ owner: id, status: 'claim_approved' }),
      Report.countDocuments({ owner: id, status: 'recovered' }),
      Report.countDocuments({ owner: id, status: 'closed' }),
      Claim.countDocuments({ finder: id, status: 'pending' }),
      Claim.countDocuments({ claimant: id, active: true }),
      Notification.countDocuments({ recipient: id, read: false }),
      Connection.countDocuments({ following: id }),
      Connection.countDocuments({ follower: id }),
    ]);
  res.json({
    data: {
      reports: { open, claimApproved, recovered, closed },
      claimsToReview,
      myActiveClaims,
      unreadNotifications,
      followers,
      following,
    },
  });
}
