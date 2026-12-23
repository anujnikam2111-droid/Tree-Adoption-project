import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { disconnectDatabase, getFirestore } from '../database/firestore.js';
import { firebaseAdminAuth } from '../config/firebase.js';

const baseUrl = process.env.E2E_BASE_URL || 'http://127.0.0.1:5000/api/v1';
const webApiKey = process.env.E2E_FIREBASE_API_KEY || process.env.FIREBASE_WEB_API_KEY;
const suffix = `${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
const password = `GreenRoots!${crypto.randomBytes(18).toString('base64url')}`;

const createdAuthUids = [];
const createdDocs = new Map();
let deviceDocId = null;

const track = (collection, document) => {
  const id = document?._id || document?.id;
  if (id) createdDocs.set(`${collection}/${id}`, { collection, id });
  return document;
};

const request = async (path, { token, method = 'GET', body, headers = {} } = {}) => {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const payload = await response.json().catch(() => ({}));
  return { status: response.status, body: payload };
};

const expectStatus = (result, expected, label) => {
  assert.equal(
    result.status,
    expected,
    `${label}: expected ${expected}, got ${result.status}: ${JSON.stringify(result.body)}`,
  );
  return result.body.data;
};

const signInWithCustomToken = async (customToken, label) => {
  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${webApiKey}`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token: customToken, returnSecureToken: true }),
    },
  );
  const payload = await response.json().catch(() => ({}));
  assert.ok(
    response.ok && payload.idToken,
    `${label}: Firebase custom-token exchange failed: ${payload.error?.message || response.status}`,
  );
  return payload.idToken;
};

const createTestUser = async (role) => {
  const email = `e2e-${role.toLowerCase()}-${suffix}@e2e.test`;
  const record = await firebaseAdminAuth().createUser({
    email,
    password,
    emailVerified: true,
    displayName: `E2E ${role}`,
  });
  createdAuthUids.push(record.uid);
  const customToken = await firebaseAdminAuth().createCustomToken(record.uid);
  const token = await signInWithCustomToken(customToken, role);
  const profile = expectStatus(await request('/auth/me', { token }), 200, `${role} profile bootstrap`);
  track('users', profile.user);
  return { uid: record.uid, email, token, profile: profile.user };
};

const setRole = async (uid, role, organizationId = null) => {
  await getFirestore().collection('users').doc(uid).set({
    role,
    organizationId,
    roleAssignedBy: 'E2E',
    updatedAt: new Date().toISOString(),
  }, { merge: true });
};

const batchDelete = async (query) => {
  const snapshot = await query.get();
  if (snapshot.empty) return;
  const batch = getFirestore().batch();
  snapshot.docs.forEach((document) => batch.delete(document.ref));
  await batch.commit();
};

const cleanup = async () => {
  const database = getFirestore();
  try {
    if (deviceDocId) {
      await batchDelete(database.collection('zoneAssignments')
        .where('type', '==', 'DEVICE').where('deviceId', '==', deviceDocId));
      await batchDelete(database.collection('telemetry').where('deviceId', '==', deviceDocId));
    }
    const treeIds = [...createdDocs.values()].filter((entry) => entry.collection === 'trees').map((entry) => entry.id);
    if (treeIds.length) {
      for (let index = 0; index < treeIds.length; index += 30) {
        await batchDelete(database.collection('zoneAssignments')
          .where('type', '==', 'TREE').where('treeId', 'in', treeIds.slice(index, index + 30)));
      }
    }
    for (const { collection, id } of createdDocs.values()) {
      await database.collection(collection).doc(id).delete().catch(() => {});
    }
  } finally {
    await Promise.all(createdAuthUids.map((uid) => firebaseAdminAuth().deleteUser(uid).catch(() => {})));
  }
};

const run = async () => {
  assert.ok(
    webApiKey,
    'E2E_FIREBASE_API_KEY (or FIREBASE_WEB_API_KEY) is required to exchange custom tokens for ID tokens.',
  );
  console.log(`Running GreenRoots Firebase workflow against ${baseUrl}`);

  const government = await createTestUser('government');
  await setRole(government.uid, 'GOVERNMENT');

  const ngoOrganization = track('organizations', expectStatus(await request('/organizations', {
    token: government.token,
    method: 'POST',
    body: {
      name: `E2E NGO ${suffix}`,
      slug: `e2e-ngo-${suffix}`,
      type: 'NGO',
      contactEmail: `ngo-${suffix}@e2e.test`,
    },
  }), 201, 'create NGO organization'));
  track('organizations', expectStatus(await request('/organizations', {
    token: government.token,
    method: 'POST',
    body: { name: `E2E Government ${suffix}`, slug: `e2e-government-${suffix}`, type: 'GOVERNMENT' },
  }), 201, 'create government organization'));

  const otherNgoOrganization = track('organizations', expectStatus(await request('/organizations', {
    token: government.token,
    method: 'POST',
    body: { name: `E2E NGO B ${suffix}`, slug: `e2e-ngo-b-${suffix}`, type: 'NGO' },
  }), 201, 'create second NGO organization'));

  const ngo = await createTestUser('ngo');
  await setRole(ngo.uid, 'NGO', ngoOrganization._id);
  const otherNgo = await createTestUser('other-ngo');
  await setRole(otherNgo.uid, 'NGO', otherNgoOrganization._id);
  const adopter = await createTestUser('adopter');
  const otherAdopter = await createTestUser('other-adopter');

  const zone = track('monitoringZones', expectStatus(await request('/monitoring-zones', {
    token: government.token,
    method: 'POST',
    body: {
      zoneCode: `Z001-${suffix}`,
      name: `E2E Zone ${suffix}`,
      organizationId: ngoOrganization._id,
      centerLocation: 'E2E field site',
      coordinates: [73.8567, 18.5204],
      expectedReportingInterval: 60,
    },
  }), 201, 'create monitoring zone'));

  const trees = [];
  const treeCodes = [];
  for (let index = 1; index <= 7; index += 1) {
    const treeCode = `TREE-${String(index).padStart(3, '0')}-${suffix}`;
    treeCodes.push(treeCode);
    trees.push(track('trees', expectStatus(await request('/trees', {
      token: ngo.token,
      method: 'POST',
      body: { treeCode, speciesId: 'ficus-benghalensis', speciesName: 'Banyan', plantationDate: '2026-01-01' },
    }), 201, `create tree ${index}`)));
  }

  expectStatus(await request(`/monitoring-zones/${zone._id}/trees`, {
    token: ngo.token,
    method: 'POST',
    body: { treeIds: trees.map((tree) => tree._id) },
  }), 200, 'assign seven trees');

  const device = track('devices', expectStatus(await request('/devices', {
    token: ngo.token,
    method: 'POST',
    body: { deviceId: `ESP32-001-${suffix}`, expectedIntervalSeconds: 60 },
  }), 201, 'register ESP32'));
  deviceDocId = device._id;
  expectStatus(await request(`/devices/${device.deviceId}/assign-zone`, {
    token: ngo.token,
    method: 'POST',
    body: { monitoringZoneId: zone._id },
  }), 200, 'assign ESP32');

  for (const tree of trees) {
    track('adoptions', expectStatus(
      await request(`/trees/${tree._id}/adopt`, { token: adopter.token, method: 'POST', body: {} }),
      201,
      `adopt ${tree.treeCode}`,
    ));
  }
  expectStatus(await request(`/trees/${trees[0]._id}/adopt`, { token: adopter.token, method: 'POST', body: {} }), 409, 'duplicate adoption');
  expectStatus(await request(`/trees/${trees[0]._id}/adopt`, { token: ngo.token, method: 'POST', body: {} }), 403, 'unauthorized NGO adoption');

  expectStatus(await request(`/trees/${trees[0]._id}`, {
    token: otherNgo.token,
    method: 'PATCH',
    body: { speciesName: 'Cross-organization edit' },
  }), 403, 'cross-organization tree update');
  expectStatus(await request(`/monitoring-zones/${zone._id}/monitoring/latest`, {
    token: otherNgo.token,
  }), 403, 'cross-organization zone monitoring');
  expectStatus(await request('/admin/users?limit=5', { token: adopter.token }), 403, 'adopter admin access');

  const myAdoptions = expectStatus(await request('/adoptions', { token: adopter.token }), 200, 'adopter tree list');
  assert.equal(myAdoptions.length, trees.length);
  const certificate = expectStatus(
    await request(`/adoptions/certificates/${myAdoptions[0].certificateId}`),
    200,
    'adoption certificate',
  );
  assert.equal(certificate.status, 'ACTIVE');
  assert.equal(certificate.tree.id, myAdoptions[0].treeId);

  const telemetry = {
    deviceId: device.deviceId,
    payloadId: `e2e-${suffix}-1`,
    timestamp: new Date().toISOString(),
    airQuality: { value: 1200, metric: 'MQ135_RAW_ADC', unit: 'ADC' },
    temperature: { metric: 'TEMPERATURE', value: 31.8, unit: 'C' },
    humidity: { metric: 'HUMIDITY', value: 52, unit: '%' },
  };
  const accepted = expectStatus(
    await request('/telemetry', { method: 'POST', body: telemetry, headers: { 'x-device-api-key': device.provisioningApiKey } }),
    201,
    'accept telemetry',
  );
  track('telemetry', accepted.record);
  assert.equal(accepted.isDuplicate, false);
  assert.equal(Object.hasOwn(accepted.record, 'oxygen'), false, 'Oxygen must not be stored when the station does not send it.');
  expectStatus(await request('/telemetry', {
    method: 'POST',
    body: { ...telemetry, payloadId: `invalid-${suffix}`, airQuality: { value: 'not-a-number', metric: 'MQ135_RAW_ADC', unit: 'ADC' } },
    headers: { 'x-device-api-key': device.provisioningApiKey },
  }), 422, 'invalid telemetry');
  const duplicate = expectStatus(await request('/telemetry', {
    method: 'POST',
    body: telemetry,
    headers: { 'x-device-api-key': device.provisioningApiKey },
  }), 200, 'duplicate telemetry');
  assert.equal(duplicate.isDuplicate, true);
  expectStatus(await request('/telemetry', {
    method: 'POST',
    body: { ...telemetry, payloadId: `unknown-${suffix}`, deviceId: `UNKNOWN-${suffix}` },
    headers: { 'x-device-api-key': device.provisioningApiKey },
  }), 401, 'unknown device');

  const latest = [];
  for (const tree of trees) {
    const result = expectStatus(await request(`/trees/${tree._id}/monitoring/latest`, { token: adopter.token }), 200, `latest ${tree.treeCode}`);
    latest.push(result);
    assert.equal(result.deviceId, device.deviceId);
    assert.equal(result.measurementScope, 'MONITORING_ZONE');
    assert.equal(result.latestReading.airQuality.value, telemetry.airQuality.value);
    assert.equal(Object.hasOwn(result.latestReading, 'oxygen'), false);
  }
  expectStatus(await request(`/trees/${trees[0]._id}/monitoring/latest`, { token: otherAdopter.token }), 403, 'unauthorized adopter monitoring');
  expectStatus(await request(`/monitoring-zones/${zone._id}/monitoring/latest`, { token: ngo.token }), 200, 'authorized NGO zone monitoring');
  assert.equal(new Set(latest.map((result) => result.monitoringZoneId.toString())).size, 1);
  const history = expectStatus(await request(`/monitoring-zones/${zone._id}/monitoring/history?interval=24h`, { token: adopter.token }), 200, 'zone history');
  assert.ok(history.readings.length >= 1);
  assert.equal(history.readings[0].deviceId, device.deviceId);
  assert.equal(history.readings[0].timestamp, telemetry.timestamp);

  const growth = track('treeGrowthUpdates', expectStatus(await request(`/trees/${trees[0]._id}/growth-updates`, {
    token: adopter.token,
    method: 'POST',
    body: {
      date: '2026-01-01',
      height: 1.25,
      dbh: 3.5,
      healthStatus: 'healthy',
      notes: 'E2E growth measurement recorded.',
    },
  }), 201, 'create growth update'));
  const growthList = expectStatus(
    await request(`/trees/${trees[0]._id}/growth-updates`, { token: adopter.token }),
    200,
    'list growth updates',
  );
  assert.equal(growthList.length, 1);
  assert.equal(growthList[0].height, 1.25);
  const patchedGrowth = expectStatus(await request(`/trees/${trees[0]._id}/growth-updates/${growth.id}`, {
    token: adopter.token,
    method: 'PATCH',
    body: { height: 1.5 },
  }), 200, 'update growth update');
  assert.equal(patchedGrowth.height, 1.5);
  expectStatus(await request(`/trees/${trees[0]._id}/growth-updates/${growth.id}`, {
    token: otherAdopter.token,
    method: 'PATCH',
    body: { height: 1.75 },
  }), 403, 'unauthorized growth update');
  expectStatus(await request(`/trees/${trees[0]._id}/growth-updates/${growth.id}`, {
    token: adopter.token,
    method: 'DELETE',
  }), 200, 'delete growth update');

  expectStatus(await request(`/devices/${device.deviceId}/simulate-offline`, { token: ngo.token, method: 'POST' }), 200, 'simulate offline');
  const offline = expectStatus(await request(`/monitoring-zones/${zone._id}/status`, { token: ngo.token }), 200, 'offline zone status');
  assert.ok(['STALE', 'OFFLINE'].includes(offline.status));
  const recovered = { ...telemetry, payloadId: `e2e-${suffix}-recovery`, timestamp: new Date().toISOString() };
  const recovery = expectStatus(await request('/telemetry', {
    method: 'POST',
    body: recovered,
    headers: { 'x-device-api-key': device.provisioningApiKey },
  }), 201, 'recovery telemetry');
  track('telemetry', recovery.record);
  const online = expectStatus(await request(`/monitoring-zones/${zone._id}/status`, { token: ngo.token }), 200, 'recovered zone status');
  assert.equal(online.status, 'ONLINE');
  expectStatus(await request(`/trees/${trees[0]._id}/monitoring/history?interval=30d&limit=1000`, { token: adopter.token }), 200, 'large historical range');

  const listed = await request('/trees?adoptionStatus=ADOPTED&limit=2');
  expectStatus(listed, 200, 'paginated tree list');
  assert.equal(listed.body.data.length, 2);
  assert.ok(listed.body.meta.total >= trees.length);
  const searched = await request(`/trees?search=${encodeURIComponent(treeCodes[0])}&limit=5`);
  expectStatus(searched, 200, 'tree search');
  assert.ok(searched.body.data.some((tree) => tree.treeCode === treeCodes[0]));

  const admin = await createTestUser('admin');
  await setRole(admin.uid, 'ADMIN');
  const users = expectStatus(await request('/admin/users?limit=5', { token: admin.token }), 200, 'admin user list');
  assert.ok(Array.isArray(users) && users.length > 0);
  const roleUpdate = expectStatus(await request(`/admin/users/${otherAdopter.uid}/role`, {
    token: admin.token,
    method: 'PATCH',
    body: { role: 'NGO', organizationId: ngoOrganization._id },
  }), 200, 'admin role update');
  assert.equal(roleUpdate.role, 'NGO');
  assert.equal(roleUpdate.organizationId, ngoOrganization._id);

  console.log('Complete GreenRoots Firebase workflow E2E passed.');
};

run()
  .catch((error) => {
    console.error(`Complete GreenRoots workflow E2E failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    try {
      await cleanup();
    } catch (error) {
      console.error(`E2E cleanup failed: ${error.message}`);
    }
    await disconnectDatabase().catch(() => {});
  });
