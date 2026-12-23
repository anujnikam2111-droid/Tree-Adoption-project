export const successResponse = (res, data, options = {}) => {
  const { statusCode = 200, message, meta } = options;
  const body = { success: true, data };
  if (message) body.message = message;
  if (meta) body.meta = meta;
  return res.status(statusCode).json(body);
};

export const errorResponse = (res, { statusCode = 500, code = 'INTERNAL_ERROR', message, details, requestId }) => {
  const error = { code, message, requestId };
  if (details) error.details = details;
  return res.status(statusCode).json({ success: false, error });
};
