import admin from 'firebase-admin';
import { getFirestore } from '../database/firestore.js';

export const firebaseAdminAuth = () => admin.auth(getFirestore().app);
