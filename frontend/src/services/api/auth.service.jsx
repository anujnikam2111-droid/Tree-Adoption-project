import {
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { firebaseAuth } from '@/config/firebase';
import { apiRequest } from './apiClient';

const normalizeUser = (firebaseUser, profile = null) => {
  if (!firebaseUser) return null;
  const email = profile?.email || firebaseUser.email || '';
  const name = profile?.displayName
    || firebaseUser.displayName
    || email.split('@')[0]
    || 'GreenRoots user';

  return {
    ...profile,
    id: profile?.id || firebaseUser.uid,
    uid: firebaseUser.uid,
    name,
    displayName: name,
    email,
    avatarUrl: profile?.avatarUrl || firebaseUser.photoURL || null,
    role: profile?.role ? String(profile.role).toLowerCase() : null,
    organizationId: profile?.organizationId || null,
    status: profile?.status || null,
  };
};

class AuthService {
  constructor() {
    this.currentUser = null;
    this.profileRequest = null;
    // React Query invokes queryFn without a receiver; keep `this` bound on the instance.
    this.getCurrentUser = this.getCurrentUser.bind(this);
  }

  async getCurrentUser() {
    // Firebase restores persisted sessions asynchronously after a page load.
    // Without this wait, an empty currentUser is mistaken for a signed-out session.
    if (typeof firebaseAuth.authStateReady === 'function') {
      await firebaseAuth.authStateReady();
    }
    const firebaseUser = firebaseAuth.currentUser;
    if (!firebaseUser) {
      this.currentUser = null;
      return null;
    }

    // Layout, route guard, and persona components ask for the profile on mount.
    // Coalesce those concurrent calls into one /auth/me request.
    if (!this.profileRequest) {
      this.profileRequest = apiRequest('/auth/me')
        .then((response) => {
          this.currentUser = normalizeUser(firebaseUser, response.data?.user);
          return this.currentUser;
        })
        .finally(() => {
          this.profileRequest = null;
        });
    }
    return this.profileRequest;
  }

  async login(email, password) {
    await signInWithEmailAndPassword(firebaseAuth, email, password);
    try {
      return await this.getCurrentUser();
    } catch (error) {
      await signOut(firebaseAuth);
      this.currentUser = null;
      throw error;
    }
  }

  async register({ name, email, password }) {
    const credential = await createUserWithEmailAndPassword(firebaseAuth, email, password);
    try {
      await updateProfile(credential.user, { displayName: name });
      await sendEmailVerification(credential.user).catch(() => {});
      await credential.user.reload();
      await credential.user.getIdToken(true);
      return await this.getCurrentUser();
    } catch (error) {
      // A Firebase account without a Firestore profile makes every retry fail with auth/email-already-in-use.
      await deleteUser(credential.user).catch(() => {});
      await signOut(firebaseAuth).catch(() => {});
      this.currentUser = null;
      throw error;
    }
  }

  async logout() {
    try {
      if (firebaseAuth.currentUser) {
        await apiRequest('/auth/logout', { method: 'POST' });
      }
    } catch {
      // Local sign-out still proceeds if server-side revocation is unavailable.
    }
    await signOut(firebaseAuth);
    this.currentUser = null;
  }

  async getAllPersonas() {
    const user = await this.getCurrentUser();
    return user ? [user] : [];
  }

  async switchPersona() {
    throw new Error('Persona switching is not available with Firebase Authentication.');
  }

  subscribe(callback) {
    let active = true;
    const unsubscribe = onAuthStateChanged(firebaseAuth, (firebaseUser) => {
      if (!active) return;
      if (!firebaseUser) {
        this.currentUser = null;
        callback(null);
        return;
      }
      this.getCurrentUser()
        .then((user) => { if (active) callback(user); })
        .catch(() => { if (active) callback(null); });
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }
}

export const authService = new AuthService();
