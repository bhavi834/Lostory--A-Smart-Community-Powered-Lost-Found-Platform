/**
 * An error that is safe to show to API clients. Anything else that reaches the
 * error handler is reported as a generic 500.
 */
export class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }

  static notFound(resource = 'Resource') {
    return new AppError(404, 'NOT_FOUND', `${resource} not found`);
  }

  static forbidden(message = 'You do not have permission to do this') {
    return new AppError(403, 'FORBIDDEN', message);
  }

  static unauthenticated(message = 'Please sign in to continue') {
    return new AppError(401, 'UNAUTHENTICATED', message);
  }

  static invalidState(message) {
    return new AppError(409, 'INVALID_STATE', message);
  }

  static conflict(message) {
    return new AppError(409, 'CONFLICT', message);
  }

  static validation(message, details) {
    return new AppError(400, 'VALIDATION_ERROR', message, details);
  }
}
