import assert from 'node:assert/strict';
import { describeApiFailure } from '../src/services/api/apiFailure.js';

const unavailable = describeApiFailure({ status: 500, body: {} });
assert.equal(unavailable.code, 'API_UNAVAILABLE');
assert.equal(unavailable.message, 'The GreenRoots API is unavailable. Please try again in a moment.');

const proxyFailure = describeApiFailure({ status: 502, body: {} });
assert.equal(proxyFailure.code, 'API_UNAVAILABLE');

const structuredFailure = describeApiFailure({
  status: 503,
  body: { error: { code: 'AUTH_SERVICE_UNAVAILABLE', message: 'Account setup is temporarily unavailable.', requestId: 'req-1' } },
});
assert.equal(structuredFailure.code, 'AUTH_SERVICE_UNAVAILABLE');
assert.equal(structuredFailure.message, 'Account setup is temporarily unavailable.');
assert.equal(structuredFailure.requestId, 'req-1');

const validationFailure = describeApiFailure({
  status: 400,
  body: { error: { code: 'VALIDATION_ERROR', message: 'The request contains invalid data.' } },
});
assert.equal(validationFailure.code, 'VALIDATION_ERROR');
assert.equal(validationFailure.message, 'The request contains invalid data.');

const notFound = describeApiFailure({ status: 404, body: {} });
assert.equal(notFound.code, 'REQUEST_ERROR');
assert.equal(notFound.message, 'The request failed with status 404.');

console.log('API failure message tests passed.');
