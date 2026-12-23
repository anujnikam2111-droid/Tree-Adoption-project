import { AppError } from '../utils/AppError.js';
import { getFirestore } from '../database/firestore.js';
import { firebaseAdminAuth } from '../config/firebase.js';
import { CONFIG } from '../config/constants.js';
import { ENV } from '../config/env.js';

const USERS = 'users';

const bootstrapAdminEmails = new Set(
  ENV.ADMIN_EMAILS.split(',').map((email) => email.trim().toLowerCase()).filter(Boolean)
);

const isVerifiedBootstrapAdmin = (email, decodedToken) => (
  decodedToken.email_verified === true && bootstrapAdminEmails.has(email)
);

const toUser = (snapshot) => {
  if (!snapshot.exists) return null;
  const data = snapshot.data();
  return { ...data, _id: snapshot.id, id: snapshot.id };
};

const publicUser = (user) => ({
  id: user.id || user._id,
  email: user.email,
  displayName: user.displayName,
  role: user.role,
  organizationId: user.organizationId || null,
  status: user.status,
});

export class AuthService {
  constructor({ usersCollection = () => getFirestore().collection(USERS) } = {}) {
    this.usersCollection = usersCollection;
  }

  async authenticateFirebaseToken(decodedToken) {
    try {
      return await this.#authenticateFirebaseToken(decodedToken);
    } catch (error) {
      if (error instanceof AppError) throw error;
      console.error(JSON.stringify({
        event: 'auth_profile_bootstrap_failed',
        errorName: error?.name || 'Error',
        errorCode: error?.code || null,
        message: typeof error?.message === 'string' ? error.message.slice(0, 500) : null,
        stack: typeof error?.stack === 'string' ? error.stack : null,
      }));
      throw new AppError(
        'Account setup is temporarily unavailable. Please try again.',
        503,
        'AUTH_SERVICE_UNAVAILABLE'
      );
    }
  }

  async #authenticateFirebaseToken(decodedToken) {
    const email = decodedToken.email?.trim().toLowerCase();
    if (!email) throw new AppError('Firebase account email is required.', 401, 'INVALID_FIREBASE_TOKEN');

    const users = this.usersCollection();
    const byUid = await users.doc(decodedToken.uid).get();
    let user = toUser(byUid);

    if (!user) {
      const byEmail = await users.where('email', '==', email).limit(1).get();
      user = byEmail.empty ? null : toUser(byEmail.docs[0]);
    }

    const bootstrapAdmin = isVerifiedBootstrapAdmin(email, decodedToken);

    if (!user) {
      const userRef = users.doc(decodedToken.uid);
      await userRef.set({
        email,
        firebaseUid: decodedToken.uid,
        displayName: decodedToken.name || email.split('@')[0],
        role: bootstrapAdmin ? CONFIG.ROLES.ADMIN : CONFIG.ROLES.ADOPTER,
        organizationId: null,
        roleAssignedBy: bootstrapAdmin ? 'BOOTSTRAP' : null,
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      user = toUser(await userRef.get());
    } else if (user.firebaseUid !== decodedToken.uid) {
      await users.doc(user.id).set({
        firebaseUid: decodedToken.uid,
        updatedAt: new Date().toISOString(),
      }, { merge: true });
      user.firebaseUid = decodedToken.uid;
    }

    // Only an admin-assigned role overrides the email allowlist; this keeps demotions durable.
    if (bootstrapAdmin && !user.roleAssignedBy && user.role !== CONFIG.ROLES.ADMIN) {
      const updatedAt = new Date().toISOString();
      await users.doc(user.id).set({
        role: CONFIG.ROLES.ADMIN,
        organizationId: null,
        roleAssignedBy: 'BOOTSTRAP',
        updatedAt,
      }, { merge: true });
      user = { ...user, role: CONFIG.ROLES.ADMIN, organizationId: null, roleAssignedBy: 'BOOTSTRAP', updatedAt };
    }

    if (user.status !== 'ACTIVE') {
      throw new AppError('This account is not active.', 403, 'ACCOUNT_INACTIVE');
    }
    return { user, claims: decodedToken };
  }

  async register() {
    throw new AppError('Use Firebase Authentication to register an account.', 410, 'USE_FIREBASE_AUTH');
  }

  async login() {
    throw new AppError('Use Firebase Authentication to sign in.', 410, 'USE_FIREBASE_AUTH');
  }

  async logout(user) {
    const userId = user.id || user._id;
    const firebaseUid = user.firebaseUid || userId;
    try {
      await firebaseAdminAuth().revokeRefreshTokens(firebaseUid);
    } catch (error) {
      if (error?.code !== 'auth/user-not-found') throw error;
    }
    await getFirestore().collection(USERS).doc(userId).set({
      updatedAt: new Date().toISOString(),
      signedOutAt: new Date().toISOString(),
    }, { merge: true });
  }

  async refresh() {
    throw new AppError('Firebase Authentication manages token refresh.', 410, 'USE_FIREBASE_AUTH');
  }

  toPublicUser(user) {
    return publicUser(user);
  }
}

export const authService = new AuthService();
