export const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || 'Internal Server Error';

  if (err.name === 'MulterError') { statusCode = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400; message = 'Upload rejected: check file size and field name'; }
  if (err.name === 'VersionError') { statusCode = 409; message = 'Record changed; refresh and try again'; }
  if (err.name === 'CastError') { statusCode = 400; message = 'Invalid identifier'; }
  if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyValue || {})[0] || 'Record';
    message = `${field} already exists`;
  }
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors).map((e) => e.message).join(', ');
  }
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
  }
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expired';
  }

  if (process.env.NODE_ENV === 'development') console.error(err.stack);

  if (statusCode >= 500 && !(err instanceof AppError) && process.env.NODE_ENV !== 'development') message = 'Internal server error';
  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

export class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    Error.captureStackTrace(this, this.constructor);
  }
}