import { Router } from 'express';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../controllers/notifications.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  listNotificationsSchema,
  notificationIdSchema,
} from '../validators/notification.validators.js';

export const notificationsRouter = Router();

notificationsRouter.use(requireAuth);

notificationsRouter.get('/', validate(listNotificationsSchema), listNotifications);
notificationsRouter.patch('/read-all', markAllNotificationsRead);
notificationsRouter.patch('/:id/read', validate(notificationIdSchema), markNotificationRead);
