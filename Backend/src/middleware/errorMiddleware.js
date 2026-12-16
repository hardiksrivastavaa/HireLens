import multer from 'multer';
import { AppError } from '../utils/errorHandler.js';

export function notFound(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

/** Turns known library errors into a status code and a readable message. */
function normalizeError(err) {
  if (err instanceof AppError) return { statusCode: err.statusCode, message: err.message };

  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE' ? 'Each file must be 5 MB or smaller' : err.message;
    return { statusCode: 400, message };
  }

  if (err.name === 'CastError') return { statusCode: 404, message: 'Comparison not found' };

  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors)
      .map((e) => e.message)
      .join(', ');
    return { statusCode: 400, message };
  }

  if (err.code === 11000) {
    return { statusCode: 409, message: 'An account with this email already exists' };
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return { statusCode: 401, message: 'Session expired, please log in again' };
  }

  return { statusCode: 500, message: 'Something went wrong on the server' };
}

// eslint-disable-next-line no-unused-vars -- Express needs 4 arguments to treat this as an error handler.
export function errorHandler(err, req, res, next) {
  const { statusCode, message } = normalizeError(err);
  const isProduction = process.env.NODE_ENV === 'production';

  if (statusCode >= 500) console.error(err);

  res.status(statusCode).json({
    success: false,
    message,
    ...(isProduction ? {} : { stack: err.stack }),
  });
}
