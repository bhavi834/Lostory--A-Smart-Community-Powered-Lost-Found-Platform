import { Notification } from '../models/Notification.js';
import { AppError } from '../utils/AppError.js';
import { paginate } from '../utils/pagination.js';

const NOTIFICATION_POPULATE = [
  { path: 'actor', select: 'name' },
  { path: 'report', select: 'title' },
  { path: 'relatedReport', select: 'title' },
];

export async function listNotifications(req, res) {
  const { unread, page, limit } = req.validated.query;
  const filter = { recipient: req.user._id };
  if (unread !== undefined) filter.read = !unread;

  const [{ items, meta }, unreadCount] = await Promise.all([
    paginate(Notification, filter, {
      page,
      limit,
      sort: { createdAt: -1, _id: -1 },
      populate: NOTIFICATION_POPULATE,
    }),
    Notification.countDocuments({ recipient: req.user._id, read: false }),
  ]);
  res.json({ data: items, meta: { ...meta, unreadCount } });
}

export async function markNotificationRead(req, res) {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.validated.params.id, recipient: req.user._id },
    { read: true },
    { returnDocument: 'after' },
  ).populate(NOTIFICATION_POPULATE);
  if (!notification) throw AppError.notFound('Notification');
  res.json({ data: notification });
}

export async function markAllNotificationsRead(req, res) {
  const result = await Notification.updateMany(
    { recipient: req.user._id, read: false },
    { read: true },
  );
  res.json({ data: { updated: result.modifiedCount } });
}
