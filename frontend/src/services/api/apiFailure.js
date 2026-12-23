export const describeApiFailure = ({ status, body }) => {
  const errorPayload = body?.error || {};
  const serverMessage = errorPayload.message || body?.message;
  const apiUnavailable = status >= 500 && !serverMessage;

  return {
    message: serverMessage
      || (apiUnavailable
        ? 'The GreenRoots API is unavailable. Please try again in a moment.'
        : `The request failed with status ${status}.`),
    code: errorPayload.code || body?.code || (apiUnavailable ? 'API_UNAVAILABLE' : 'REQUEST_ERROR'),
    details: errorPayload.details || body?.details,
    requestId: errorPayload.requestId || body?.requestId,
  };
};
