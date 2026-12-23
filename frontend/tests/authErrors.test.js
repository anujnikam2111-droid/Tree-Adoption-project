import assert from 'node:assert/strict';
import { friendlyAuthError } from '../src/utils/authErrors.js';

assert.equal(
  friendlyAuthError({ code: 'auth/invalid-credential', message: 'Firebase: Error (auth/invalid-credential).' }),
  'Email or password is incorrect.'
);
assert.equal(
  friendlyAuthError({ code: 'auth/invalid-login-credentials', message: 'INVALID_LOGIN_CREDENTIALS' }),
  'Email or password is incorrect.'
);
assert.equal(
  friendlyAuthError({ code: 'auth/email-already-in-use', message: 'Firebase: Error (auth/email-already-in-use).' }),
  'An account with this email already exists. Sign in instead.'
);
assert.equal(
  friendlyAuthError({ code: 'auth/too-many-requests', message: 'Firebase: Error (auth/too-many-requests).' }),
  'Too many attempts. Please wait a moment and try again.'
);
assert.equal(
  friendlyAuthError({ code: 'API_UNAVAILABLE', message: 'The GreenRoots API is unavailable. Please try again in a moment.' }),
  'The GreenRoots API is unavailable. Please try again in a moment.'
);
assert.equal(
  friendlyAuthError({ code: 'AUTH_SERVICE_UNAVAILABLE', message: 'Account setup is temporarily unavailable. Please try again.' }),
  'Account setup is temporarily unavailable. Please try again.'
);
assert.equal(friendlyAuthError({}), 'Authentication failed. Please try again.');

console.log('Authentication error message tests passed.');
