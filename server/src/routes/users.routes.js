import { Router } from 'express';
import {
  followUser,
  getProfile,
  listFollowers,
  listFollowing,
  unfollowUser,
  updateProfile,
} from '../controllers/users.controller.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { connectionsSchema, updateProfileSchema, userIdSchema } from '../validators/user.validators.js';

export const usersRouter = Router();

usersRouter.patch('/me', requireAuth, validate(updateProfileSchema), updateProfile);
usersRouter.get('/:id', optionalAuth, validate(userIdSchema), getProfile);
usersRouter.post('/:id/follow', requireAuth, validate(userIdSchema), followUser);
usersRouter.delete('/:id/follow', requireAuth, validate(userIdSchema), unfollowUser);
usersRouter.get('/:id/followers', validate(connectionsSchema), listFollowers);
usersRouter.get('/:id/following', validate(connectionsSchema), listFollowing);
