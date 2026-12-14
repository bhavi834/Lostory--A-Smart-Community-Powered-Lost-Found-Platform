import mongoose from 'mongoose';
import multer from 'multer';
import { config } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const MULTER_ERRORS = {
  LIMIT_FILE_SIZE: [413, 'PAYLOAD_TOO_LARGE', 'Each photo must be 5 MB or smaller'],
  LIMIT_FILE_COUNT: [400, 'INVALID_UPLOAD', 'You can upload at most 4 photos'],
  LIMIT_UNEXPECTED_FILE: [400, 'INVALID_UPLOAD', 'Send up to 4 photos in the "photos" field'],
};

function toAppError(err) {
  if (err instanceof AppError) return err;

  if (err.type === 'entity.parse.failed') {
    return new AppError(400, 'INVALID_JSON', 'Request body is not valid JSON');
  }
  if (err.type === 'entity.too.large') {
    return new AppError(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large');
  }
  if (err instanceof multer.MulterError) {
    const [status, code, message] = MULTER_ERRORS[err.code] ?? [400, 'INVALID_UPLOAD', err.message];
    return new AppError(status, code, message);
  }
  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => ({ path: e.path, message: e.message }));
    return AppError.validation('Request validation failed', details);
  }
  if (err instanceof mongoose.Error.CastError) {
    return AppError.validation(`Invalid value for ${err.path}`);
  }
  if (err.code === 11000) {
    return new AppError(409, 'CONFLICT', 'This record already exists');
  }
  return new AppError(500, 'INTERNAL_ERROR', 'Something went wrong. Please try again later.');
}

export function routeNotFound(req, res) {
  res.status(404).json({
    error: { code: 'ROUTE_NOT_FOUND', message: `No route for ${req.method} ${req.path}` },
  });
}

// Express recognises error handlers by their four-argument signature.
export function errorHandler(err, req, res, _next) {
  const appError = toAppError(err);

  if (appError.status >= 500 && config.NODE_ENV !== 'test') {
    console.error(err);
  }

  const body = { code: appError.code, message: appError.message };
  if (appError.details) body.details = appError.details;
  if (appError.status >= 500 && config.NODE_ENV === 'development') body.stack = err.stack;

  res.status(appError.status).json({ error: body });
}
