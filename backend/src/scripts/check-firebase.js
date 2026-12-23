import fs from 'node:fs';
import { ENV } from '../config/env.js';
import { admin, connectDatabase, disconnectDatabase, getServiceAccountPath } from '../database/firestore.js';

const fail = (message) => {
  console.error(`[check:firebase] ${message}`);
  process.exitCode = 1;
};

const run = async () => {
  if (!ENV.FIREBASE_PROJECT_ID) {
    fail('FIREBASE_PROJECT_ID is not configured.');
    return;
  }
  if (!ENV.FIREBASE_SERVICE_ACCOUNT_PATH) {
    fail('FIREBASE_SERVICE_ACCOUNT_PATH is not configured. Create backend/.env from backend/.env.example.');
    return;
  }
  if (!fs.existsSync(getServiceAccountPath())) {
    fail('The service account file was not found at the configured path.');
    return;
  }

  console.log('[check:firebase] Environment variables and service account file are present.');

  try {
    await connectDatabase();
    console.log('[check:firebase] Firestore reachable.');

    const { users } = await admin.auth().listUsers(1);
    console.log(`[check:firebase] Firebase Auth Admin reachable (sampled ${users.length} account(s)).`);
  } catch (error) {
    fail(`Firebase verification failed: ${error.message}`);
  } finally {
    await disconnectDatabase();
  }
};

await run();
