import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ENV } from '../config/env.js';
import { disconnectDatabase, getFirestore } from '../database/firestore.js';

const collections = ['organizations', 'monitoringZones', 'devices', 'trees', 'telemetry', 'zoneAssignments'];
const DELETE_BATCH_SIZE = 400;

export const assertSeedingAllowed = (environment = ENV.NODE_ENV) => {
  if (environment === 'production') {
    throw new Error('Database seeding is disabled in production.');
  }
};

const writeCollection = async (batch, collection, id, data) => {
  batch.set(getFirestore().collection(collection).doc(id), {
    ...data,
    createdAt: data.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }, { merge: true });
};

export async function seedDatabase(force = false) {
  assertSeedingAllowed();
  const database = getFirestore();
  const existing = await database.collection('monitoringZones').limit(1).get();
  if (!existing.empty && !force) return { message: 'Database already contains seeded data.' };

  if (force) {
    for (const collection of collections) {
      while (true) {
        const snapshots = await database.collection(collection).limit(DELETE_BATCH_SIZE).get();
        if (snapshots.empty) break;
        const batch = database.batch();
        snapshots.docs.forEach((snapshot) => batch.delete(snapshot.ref));
        await batch.commit();
      }
    }
  }

  const now = Date.now();
  const organizations = [
    { id: 'org-ngo-01', type: 'NGO', name: 'Sahyadri Rainforest Foundation', slug: 'sahyadri-rainforest-foundation', code: 'SRF-INDIA', verificationStatus: 'VERIFIED', status: 'ACTIVE' },
    { id: 'org-gov-01', type: 'GOVERNMENT', name: 'State Forest & Climate Ministry', slug: 'state-forest-climate-ministry', code: 'SFCM-IN', verificationStatus: 'VERIFIED', status: 'ACTIVE' },
  ];
  const zones = [
    { id: 'zone-alpha', zoneCode: 'ZONE-A01', name: 'Sundarbans Delta Zone A', description: 'High-salinity mangrove habitat monitoring station.', organizationId: 'org-ngo-01', centerLocation: 'Sundarbans Delta, West Bengal', coordinates: [21.9497, 89.1833], radiusMeters: 300, activeDeviceId: 'dev-001', expectedReportingInterval: 60, status: 'ONLINE' },
    { id: 'zone-beta', zoneCode: 'ZONE-B02', name: 'Western Ghats Ridge Zone B', description: 'Sub-tropical evergreen ridge canopy sensor station.', organizationId: 'org-ngo-01', centerLocation: 'Madikeri, Karnataka', coordinates: [14.1524, 75.3489], radiusMeters: 450, activeDeviceId: 'dev-002', expectedReportingInterval: 60, status: 'ONLINE' },
    { id: 'zone-gamma', zoneCode: 'ZONE-C03', name: 'Aravalli Semi-Arid Zone C', description: 'Dry deciduous reforestation corridor station.', organizationId: 'org-gov-01', centerLocation: 'Ajmer Ridge, Rajasthan', coordinates: [27.0255, 74.2201], radiusMeters: 200, activeDeviceId: 'dev-003', expectedReportingInterval: 60, status: 'OFFLINE' },
  ];
  const deviceSpecs = [
    ['dev-001', 'ESP32-001', 'org-ngo-01', 'zone-alpha', 'gr_esp32_key_001_sundarbans', 15, '1.2.4'],
    ['dev-002', 'ESP32-002', 'org-ngo-01', 'zone-beta', 'gr_esp32_key_002_wghats', 45, '1.2.4'],
    ['dev-003', 'ESP32-003', 'org-gov-01', 'zone-gamma', 'gr_esp32_key_003_aravalli', 14400, '1.1.8'],
  ];
  const trees = [
    ['GR-SD-2024-001', 'sp-mangrove', 'Red Mangrove', 'zone-alpha', 'ADOPTED'],
    ['GR-SD-2024-002', 'sp-mangrove', 'Red Mangrove', 'zone-alpha', 'ADOPTED'],
    ['GR-SD-2024-003', 'sp-mangrove', 'Sundari Tree', 'zone-alpha', 'AVAILABLE'],
    ['GR-SD-2024-004', 'sp-mangrove', 'Grey Mangrove', 'zone-alpha', 'AVAILABLE'],
    ['GR-SD-2024-005', 'sp-mangrove', 'Sundari Tree', 'zone-alpha', 'AVAILABLE'],
    ['GR-SD-2024-006', 'sp-mangrove', 'Red Mangrove', 'zone-alpha', 'RESERVED'],
    ['GR-WG-2023-142', 'sp-teak', 'Grand Teak', 'zone-beta', 'ADOPTED'],
    ['GR-WG-2024-117', 'sp-banyan', 'Sacred Banyan', 'zone-beta', 'RESERVED'],
    ['GR-WG-2024-118', 'sp-teak', 'Grand Teak', 'zone-beta', 'AVAILABLE'],
    ['GR-WG-2024-119', 'sp-rosewood', 'Malabar Rosewood', 'zone-beta', 'AVAILABLE'],
    ['GR-WG-2024-120', 'sp-rosewood', 'Malabar Rosewood', 'zone-beta', 'AVAILABLE'],
    ['GR-AR-2024-088', 'sp-neem', 'Indian Neem', 'zone-gamma', 'AVAILABLE'],
    ['GR-AR-2024-089', 'sp-neem', 'Indian Neem', 'zone-gamma', 'AVAILABLE'],
    ['GR-AR-2024-090', 'sp-khejri', 'Desert Khejri', 'zone-gamma', 'AVAILABLE'],
    ['GR-AR-2024-091', 'sp-khejri', 'Desert Khejri', 'zone-gamma', 'AVAILABLE'],
  ];

  let batch = database.batch();
  organizations.forEach(({ id, ...data }) => writeCollection(batch, 'organizations', id, data));
  zones.forEach(({ id, ...data }) => writeCollection(batch, 'monitoringZones', id, data));
  deviceSpecs.forEach(([id, deviceId, organizationId, zoneId, apiKey, ageSeconds, firmwareVersion]) => {
    writeCollection(batch, 'devices', id, {
      deviceId, organizationId, assignedMonitoringZoneId: zoneId,
      apiKeyHash: crypto.createHash('sha256').update(apiKey).digest('hex'),
      expectedReportingInterval: 60, firmwareVersion, status: 'ACTIVE',
      lastSeenAt: new Date(now - ageSeconds * 1000).toISOString(),
    });
  });
  trees.forEach(([treeCode, speciesId, speciesName, zoneId, adoptionStatus]) => writeCollection(batch, 'trees', treeCode, {
    treeCode, speciesId, speciesName, organizationId: zoneId === 'zone-gamma' ? 'org-gov-01' : 'org-ngo-01',
    activeMonitoringZoneId: zoneId, status: 'AVAILABLE', adoptionStatus, plantationDate: '2024-01-15',
  }));
  await batch.commit();

  const telemetryBatch = database.batch();
  let telemetryCount = 0;
  for (let hours = 30 * 24; hours >= 0; hours -= 2) {
    const point = new Date(now - hours * 60 * 60 * 1000);
    const adc = Math.round(1200 + Math.sin((point.getUTCHours() - 6) * Math.PI / 12) * 120);
    const reading = { deviceId: 'dev-001', deviceCode: 'ESP32-001', monitoringZoneId: 'zone-alpha', organizationId: 'org-ngo-01', sensorTimestamp: point.toISOString(), receivedAt: new Date(point.getTime() + 120).toISOString(), airQuality: { value: adc, metric: 'MQ135_RAW_ADC', unit: 'ADC' }, temperature: { value: 26.5, unit: '°C' }, humidity: { value: 70, unit: '%' }, firmwareVersion: '1.2.4', validationStatus: 'VALID', idempotencyKey: `seed-alpha-${point.toISOString()}`, payloadHash: crypto.createHash('sha256').update(point.toISOString()).digest('hex'), assignmentSnapshot: { deviceId: 'dev-001', monitoringZoneId: 'zone-alpha' } };
    telemetryBatch.set(database.collection('telemetry').doc(), { ...reading, createdAt: reading.receivedAt });
    telemetryCount += 1;
  }
  await telemetryBatch.commit();
  return { message: 'Database seeded successfully in Firebase.', zonesCount: zones.length, devicesCount: deviceSpecs.length, treesCount: trees.length, telemetryCount };
}

const isDirectRun = process.argv[1]
  && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  try {
    const result = await seedDatabase(process.argv.includes('--force'));
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(`Seed failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}
