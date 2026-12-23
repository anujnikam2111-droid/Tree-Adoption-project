/**
 * One-time backfill for the denormalized zone latest reading.
 *
 * Latest monitoring reads `monitoringZones/{id}.latestReading`, which ingestion
 * writes on every accepted reading. Zones with telemetry ingested before that
 * field existed need this scan. It is additive: only the latestReading field is
 * written, using records that already exist in the telemetry collection.
 */
import { getFirestore, admin } from '../database/firestore.js';
import { isNewerOrEqualTimestamp } from '../services/telemetry.service.js';

if (process.env.NODE_ENV === 'production' && !process.argv.includes('--confirm-production')) {
  throw new Error('Refusing to backfill latest readings in production without --confirm-production.');
}

const db = getFirestore();
const zones = await db.collection('monitoringZones').get();
let updated = 0;

for (const zoneDocument of zones.docs) {
  const zone = zoneDocument.data();
  if (!zone.activeDeviceId) {
    console.log(`${zoneDocument.id}: no active device`);
    continue;
  }

  const snapshot = await db.collection('telemetry')
    .where('monitoringZoneId', '==', zoneDocument.id)
    .where('deviceId', '==', zone.activeDeviceId)
    .where('validationStatus', '==', 'VALID')
    .get();

  if (snapshot.empty) {
    console.log(`${zoneDocument.id}: no accepted readings`);
    continue;
  }

  const latest = snapshot.docs
    .map((document) => ({ ...document.data(), _id: document.id, id: document.id }))
    .sort((left, right) => new Date(right.sensorTimestamp) - new Date(left.sensorTimestamp))[0];

  if (!isNewerOrEqualTimestamp(latest.sensorTimestamp, zone.latestReading?.sensorTimestamp)) {
    console.log(`${zoneDocument.id}: latestReading already current`);
    continue;
  }

  await zoneDocument.ref.update({ latestReading: latest });
  updated += 1;
  console.log(`${zoneDocument.id}: latest ${latest.sensorTimestamp} from ${latest.deviceCode} (${snapshot.size} readings scanned)`);
}

console.log(`Backfill complete. Zones updated: ${updated}`);
await admin.app().delete();
