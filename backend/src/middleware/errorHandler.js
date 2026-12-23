import { ZodError } from 'zod';
import { errorResponse } from '../utils/apiResponse.js';

export const notFoundHandler = (req, res) => errorResponse(res, {
  statusCode: 404,
  code: 'ROUTE_NOT_FOUND',
  message: 'The requested resource was not found.',
  requestId: req.requestId,
});

export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  if (err instanceof ZodError) {
    return errorResponse(res, {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'The request contains invalid data.',
      details: err.issues,
      requestId: req.requestId,
    });
  }

  const statusCode = Number.isInteger(err.statusCode) ? err.statusCode : 500;
  const isSafeToExpose = err.isOperational || statusCode < 500;
  if (statusCode >= 500) console.error(JSON.stringify({
    event: 'unhandled_error',
    requestId: req.requestId,
    message: err.message,
    stack: err.stack,
  }));

  return errorResponse(res, {
    statusCode,
    code: isSafeToExpose ? (err.code || err.name || 'REQUEST_ERROR') : 'INTERNAL_ERROR',
    message: isSafeToExpose ? err.message : 'An unexpected server error occurred.',
    details: isSafeToExpose ? err.details : undefined,
    requestId: req.requestId,
  });
};
