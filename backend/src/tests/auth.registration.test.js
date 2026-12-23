import assert from 'node:assert/strict';
import { AppError } from '../utils/AppError.js';

process.env.ADMIN_EMAILS = 'bootstrap@example.test';
process.env.FIREBASE_SERVICE_ACCOUNT_PATH = '';

const { AuthService } = await import('../services/auth.service.js');

const createUsersStore = (seed = {}) => {
  const records = new Map(Object.entries(seed).map(([id, data]) => [id, { ...data }]));

  const collection = {
    doc(id) {
      return {
        async get() {
          return {
            exists: records.has(id),
            id,
            data: () => records.get(id),
          };
        },
        async set(data, options = {}) {
          records.set(id, options.merge ? { ...(records.get(id) || {}), ...data } : { ...data });
        },
      };
    },
    where(field, operator, value) {
      assert.equal(operator, '==');
      return {
        limit(count) {
          assert.equal(count, 1);
          return {
            async get() {
              const docs = [...records.entries()]
                .filter(([, data]) => data[field] === value)
                .map(([id, data]) => ({ id, exists: true, data: () => data }));
              return { empty: docs.length === 0, docs };
            },
          };
        },
      };
    },
  };

  return { collection, records };
};

const serviceFor = (store) => new AuthService({ usersCollection: () => store.collection });

const tokenFor = (overrides = {}) => ({
  uid: 'uid-new',
  email: 'new.user@example.test',
  email_verified: false,
  name: 'New User',
  ...overrides,
});

const isServiceUnavailable = (error) => {
  assert.ok(error instanceof AppError);
  assert.equal(error.statusCode, 503);
  assert.equal(error.code, 'AUTH_SERVICE_UNAVAILABLE');
  assert.equal(error.message, 'Account setup is temporarily unavailable. Please try again.');
  return true;
};

const captureErrorLogs = async (operation) => {
  const logs = [];
  const original = console.error;
  console.error = (...args) => logs.push(args.map(String).join(' '));
  try {
    await operation();
  } finally {
    console.error = original;
  }
  return logs;
};

try {
  const ordinaryStore = createUsersStore();
  const ordinary = await serviceFor(ordinaryStore).authenticateFirebaseToken(
    tokenFor({ role: 'ADMIN', email: 'New.User@Example.Test' })
  );
  assert.equal(ordinary.user.id, 'uid-new');
  assert.equal(ordinary.user.email, 'new.user@example.test');
  assert.equal(ordinary.user.role, 'ADOPTER');
  assert.equal(ordinary.user.organizationId, null);
  assert.equal(ordinary.user.roleAssignedBy, null);
  assert.equal(ordinary.user.status, 'ACTIVE');
  assert.equal(ordinaryStore.records.get('uid-new').role, 'ADOPTER');

  const verifiedAdmin = await serviceFor(createUsersStore()).authenticateFirebaseToken(
    tokenFor({ uid: 'uid-admin', email: 'bootstrap@example.test', email_verified: true })
  );
  assert.equal(verifiedAdmin.user.role, 'ADMIN');
  assert.equal(verifiedAdmin.user.roleAssignedBy, 'BOOTSTRAP');

  const unverifiedAdmin = await serviceFor(createUsersStore()).authenticateFirebaseToken(
    tokenFor({ uid: 'uid-unverified', email: 'bootstrap@example.test', email_verified: false })
  );
  assert.equal(unverifiedAdmin.user.role, 'ADOPTER');

  const provisionedStore = createUsersStore({
    'uid-ngo': {
      email: 'ngo@example.test',
      firebaseUid: 'uid-ngo',
      displayName: 'NGO User',
      role: 'NGO',
      roleAssignedBy: 'ADMIN',
      organizationId: 'org-1',
      status: 'ACTIVE',
    },
  });
  const provisioned = await serviceFor(provisionedStore).authenticateFirebaseToken(
    tokenFor({ uid: 'uid-ngo', email: 'ngo@example.test', email_verified: true, role: 'ADMIN' })
  );
  assert.equal(provisioned.user.role, 'NGO');
  assert.equal(provisioned.user.organizationId, 'org-1');

  const legacyStore = createUsersStore({
    'profile-legacy': {
      email: 'adopter@example.test',
      firebaseUid: 'old-uid',
      displayName: 'Adopter',
      role: 'ADOPTER',
      roleAssignedBy: null,
      organizationId: null,
      status: 'ACTIVE',
    },
  });
  const legacy = await serviceFor(legacyStore).authenticateFirebaseToken(
    tokenFor({ uid: 'new-uid', email: 'adopter@example.test' })
  );
  assert.equal(legacy.user.id, 'profile-legacy');
  assert.equal(legacy.user.firebaseUid, 'new-uid');
  assert.equal(legacyStore.records.get('profile-legacy').firebaseUid, 'new-uid');

  const existingStore = createUsersStore({
    'uid-existing': {
      email: 'existing@example.test',
      firebaseUid: 'uid-existing',
      displayName: 'Existing Adopter',
      role: 'ADOPTER',
      roleAssignedBy: null,
      organizationId: null,
      status: 'ACTIVE',
    },
  });
  const existingService = serviceFor(existingStore);
  const existing = await existingService.authenticateFirebaseToken(
    tokenFor({ uid: 'uid-existing', email: 'existing@example.test' })
  );
  assert.equal(existing.user.id, 'uid-existing');
  assert.equal(existing.user.role, 'ADOPTER');
  assert.deepEqual(existingService.toPublicUser(existing.user), {
    id: 'uid-existing',
    email: 'existing@example.test',
    displayName: 'Existing Adopter',
    role: 'ADOPTER',
    organizationId: null,
    status: 'ACTIVE',
  });

  const inactiveStore = createUsersStore({
    'uid-inactive': {
      email: 'inactive@example.test',
      firebaseUid: 'uid-inactive',
      role: 'ADOPTER',
      status: 'SUSPENDED',
    },
  });
  await assert.rejects(
    serviceFor(inactiveStore).authenticateFirebaseToken(
      tokenFor({ uid: 'uid-inactive', email: 'inactive@example.test' })
    ),
    (error) => error instanceof AppError && error.statusCode === 403 && error.code === 'ACCOUNT_INACTIVE'
  );

  const lookupFailure = new AuthService({
    usersCollection: () => ({
      doc: () => ({
        async get() {
          const error = new Error('firestore unavailable');
          error.code = 'unavailable';
          throw error;
        },
      }),
    }),
  });
  const lookupLogs = await captureErrorLogs(() => assert.rejects(
    lookupFailure.authenticateFirebaseToken(tokenFor()),
    isServiceUnavailable
  ));
  assert.equal(lookupLogs.length, 1);
  assert.match(lookupLogs[0], /firestore unavailable/);
  assert.ok(!lookupLogs[0].includes('new.user@example.test'));

  const writeFailure = new AuthService({
    usersCollection: () => ({
      doc: () => ({
        async get() {
          return { exists: false, id: 'uid-new', data: () => undefined };
        },
        async set() {
          const error = new Error('permission denied');
          error.code = 'permission-denied';
          throw error;
        },
      }),
      where: () => ({
        limit: () => ({
          async get() {
            return { empty: true, docs: [] };
          },
        }),
      }),
    }),
  });
  const writeLogs = await captureErrorLogs(() => assert.rejects(
    writeFailure.authenticateFirebaseToken(tokenFor()),
    isServiceUnavailable
  ));
  assert.equal(writeLogs.length, 1);
  assert.match(writeLogs[0], /permission denied/);
  assert.ok(!writeLogs[0].includes('new.user@example.test'));

  console.log('Auth registration profile and Firestore failure tests passed.');
} catch (error) {
  console.error(error);
  process.exitCode = 1;
}
