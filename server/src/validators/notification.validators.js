import { z } from 'zod';
import { idParams, paginationQuery } from './common.js';

export const listNotificationsSchema = {
  query: z.object({
    unread: z.stringbool().optional(),
    ...paginationQuery({ defaultLimit: 20 }),
  }),
};

export const notificationIdSchema = { params: idParams };
