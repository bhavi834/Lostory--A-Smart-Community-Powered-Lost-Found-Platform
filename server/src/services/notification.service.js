import { Notification } from '../models/Notification.js';

/**
 * Records an in-app notification. Notifications are a side effect: a failure here is
 * logged but never undoes or fails the action that triggered it.
 */
export async function notify({ recipient, actor = null, type, message, ...refs }) {
  if (actor && String(actor) === String(recipient)) return null;

  try {
    return await Notification.create({ recipient, actor, type, message, ...refs });
  } catch (err) {
    // Duplicate potential-match notifications are expected and silently skipped.
    if (err.code !== 11000) {
      console.error('Failed to create notification', err);
    }
    return null;
  }
}
