import { firebaseAuth } from '@/config/firebase';
import { describeApiFailure } from './apiFailure';

// Same-origin by default so the Vite dev proxy handles /api.
// Set VITE_API_BASE_URL to an absolute API origin only when serving the SPA elsewhere.
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/+$/, '');
const REQUEST_TIMEOUT_MS = 15000;

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'NETWORK_ERROR', details, requestId, retryAfter } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
    this.retryAfter = retryAfter;
  }

  get isUnauthorized() { return this.status === 401; }
  get isForbidden() { return this.status === 403; }
  get isNotFound() { return this.status === 404; }
  get isConflict() { return this.status === 409; }
  get isValidation() { return this.status === 400 || this.status === 422; }
  get isRateLimited() { return this.status === 429; }
  get isServerError() { return this.status >= 500; }
}

const getAccessToken = async () => {
  // Firebase restores persisted sessions asynchronously after a page load. Requesting before
  // that completes would send an unauthenticated call and bounce the user to the login page.
  if (typeof firebaseAuth.authStateReady === 'function') {
    await firebaseAuth.authStateReady();
  }
  const firebaseUser = firebaseAuth.currentUser;
  if (firebaseUser) return firebaseUser.getIdToken();
  return typeof window !== 'undefined' ? localStorage.getItem('greenroots_access_token') : null;
};

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

const retryDelay = (response, attempt) => {
  const retryAfter = Number(response.headers.get('retry-after'));
  if (Number.isFinite(retryAfter) && retryAfter >= 0) return Math.min(retryAfter * 1000, 5000);
  return Math.min(250 * (2 ** attempt), 2000);
};

const shouldRetry = (response, method, attempt) => (
  attempt < 2
  && ['GET', 'HEAD', 'OPTIONS'].includes(method)
  && (response.status === 429 || response.status >= 500)
);

const parseBody = async (response) => response.json().catch(() => ({}));

export const apiRequest = async (path, options = {}) => {
  const { headers = {}, retry = true, ...requestOptions } = options;
  const method = (requestOptions.method || 'GET').toUpperCase();
  let attempt = 0;

  while (true) {
    let response;
    try {
      const accessToken = await getAccessToken();
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
      try {
        response = await fetch(`${API_BASE}${path}`, {
          ...requestOptions,
          // Authenticated API responses must never be revalidated from the HTTP cache:
          // a 304 has no body, which would look like a failed auth check.
          cache: 'no-store',
          signal: controller.signal,
          headers: {
            Accept: 'application/json',
            ...(requestOptions.body ? { 'Content-Type': 'application/json' } : {}),
            ...headers,
            ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
          },
        });
      } finally {
        clearTimeout(timeout);
      }
    } catch (cause) {
      throw new ApiError('Unable to reach the GreenRoots API.', { details: cause });
    }

    if (retry && shouldRetry(response, method, attempt)) {
      await wait(retryDelay(response, attempt));
      attempt += 1;
      continue;
    }

    const body = await parseBody(response);
    if (response.ok) return body;

    const failure = describeApiFailure({ status: response.status, body });
    const error = new ApiError(failure.message, {
      status: response.status,
      code: failure.code,
      details: failure.details,
      requestId: failure.requestId,
      retryAfter: response.headers.get('retry-after'),
    });
    if (error.isUnauthorized && typeof window !== 'undefined') {
      localStorage.removeItem('greenroots_access_token');
      localStorage.removeItem('greenroots_auth_user');
      window.dispatchEvent(new CustomEvent('greenroots:auth-required', { detail: error }));
    }
    throw error;
  }
};
