import fs from 'node:fs';
import path from 'node:path';
import admin from 'firebase-admin';
import { BACKEND_ROOT, ENV } from '../config/env.js';

let firebaseApp;
let firestore;
let initializationError = null;

export const getServiceAccountPath = (configuredPath = ENV.FIREBASE_SERVICE_ACCOUNT_PATH) => (
  path.isAbsolute(configuredPath) ? configuredPath : path.resolve(BACKEND_ROOT, configuredPath)
);

const initializeFirebase = () => {
  if (firebaseApp) return firebaseApp;
  if (initializationError) throw initializationError;
  if (!ENV.FIREBASE_SERVICE_ACCOUNT_PATH) {
    initializationError = new Error('FIREBASE_SERVICE_ACCOUNT_PATH must be configured in backend/.env.');
    throw initializationError;
  }

  try {
    const rawServiceAccount = fs.readFileSync(getServiceAccountPath(), 'utf8');
    let serviceAccount;
    try {
      serviceAccount = JSON.parse(rawServiceAccount);
    } catch {
      throw new Error('Firebase service account file is not valid JSON.');
    }

    const missingFields = ['project_id', 'client_email', 'private_key']
      .filter((field) => typeof serviceAccount[field] !== 'string' || !serviceAccount[field].trim());
    if (missingFields.length > 0) {
      throw new Error(`Firebase service account is missing required fields: ${missingFields.join(', ')}.`);
    }
    if (serviceAccount.project_id !== ENV.FIREBASE_PROJECT_ID) {
      throw new Error('Firebase service account project_id does not match FIREBASE_PROJECT_ID.');
    }

    firebaseApp = admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      projectId: ENV.FIREBASE_PROJECT_ID,
    });
    return firebaseApp;
  } catch (error) {
    initializationError = error;
    throw error;
  }
};

export const getFirestore = () => {
  if (!firestore) firestore = admin.firestore(initializeFirebase());
  return firestore;
};

export const connectDatabase = async () => {
  const database = getFirestore();
  await database.collection('_system').doc('readiness').set(
    { checkedAt: admin.firestore.FieldValue.serverTimestamp() },
    { merge: true },
  );
  return database;
};

export const disconnectDatabase = async () => {
  if (firebaseApp) {
    await firebaseApp.delete();
    firebaseApp = null;
    firestore = null;
  }
};

export const getDatabaseReadiness = () => ({
  connected: Boolean(firebaseApp && firestore),
  state: firebaseApp && firestore ? 'connected' : 'disconnected',
  error: initializationError?.message || null,
});

export { admin };
