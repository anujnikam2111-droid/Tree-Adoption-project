const AUTH_ERROR_MESSAGES = {
  'auth/invalid-credential': 'Email or password is incorrect.',
  'auth/invalid-login-credentials': 'Email or password is incorrect.',
  'auth/wrong-password': 'Email or password is incorrect.',
  'auth/user-not-found': 'Email or password is incorrect.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/missing-password': 'Enter your password.',
  'auth/email-already-in-use': 'An account with this email already exists. Sign in instead.',
  'auth/weak-password': 'Choose a stronger password.',
  'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
  'auth/network-request-failed': 'Unable to reach Firebase Authentication. Check your connection and try again.',
  'auth/configuration-not-found': 'Authentication is not configured for this Firebase project.',
  'auth/operation-not-allowed': 'Email and password sign-in is disabled for this Firebase project.',
  'auth/invalid-api-key': 'The Firebase API key is not valid for this project.',
  'auth/unauthorized-domain': 'This domain is not authorized for Firebase Authentication.',
  'auth/requires-recent-login': 'Please sign in again to continue.',
  'auth/user-disabled': 'This account has been disabled.',
};

export const friendlyAuthError = (error) => (
  AUTH_ERROR_MESSAGES[error?.code] || error?.message || 'Authentication failed. Please try again.'
);
