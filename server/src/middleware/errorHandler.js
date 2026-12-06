import multer from 'multer';
import { ZodError } from 'zod';
import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found`,
    },
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    const fieldErrors = {};
    for (const issue of err.issues) {
      const key = issue.path.join('.') || 'form';
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: err.issues[0]?.message || 'Validation failed',
        details: fieldErrors,
      },
    });
  }

  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded file exceeds the 5 MB size limit'
        : err.message;
    return res.status(400).json({
      error: {
        code: 'UPLOAD_ERROR',
        message,
      },
    });
  }

  if (err?.code === 11000) {
    const duplicateField = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'field';
    return res.status(409).json({
      error: {
        code: 'CONFLICT',
        message: `That ${duplicateField} is already taken`,
        details: { [duplicateField]: `That ${duplicateField} is already in use` },
      },
    });
  }

  if (err?.name === 'ValidationError') {
    const details = {};
    for (const [k, v] of Object.entries(err.errors || {})) {
      details[k] = v.message;
    }
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: Object.values(details)[0] || 'Invalid input data',
        details,
      },
    });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({
      error: {
        code: 'INVALID_ID',
        message: 'Invalid resource identifier',
      },
    });
  }

  if (err?.isOperational) {
    return res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    });
  }

  console.error('[Server Error]', err);

  return res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: env.isProd ? 'Something went wrong on the server' : err.message || 'Internal Server Error',
    },
  });
}
