import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

const firebaseConfig = JSON.parse(fs.readFileSync(path.join(root, 'firebase.json'), 'utf8'));
assert.equal(firebaseConfig.firestore.rules, 'firestore.rules');
assert.equal(firebaseConfig.firestore.indexes, 'firestore.indexes.json');

const rules = fs.readFileSync(path.join(root, firebaseConfig.firestore.rules), 'utf8');
assert.match(rules, /allow read, write: if false;/, 'Firestore rules must deny direct client access');
assert.doesNotMatch(rules, /allow (read|write)[^;]*if true/, 'Firestore rules must not allow open access');
assert.doesNotMatch(rules, /request\.auth/, 'Client role claims must not participate in Firestore authorization');

const indexes = JSON.parse(fs.readFileSync(path.join(root, firebaseConfig.firestore.indexes), 'utf8'));
assert.ok(Array.isArray(indexes.indexes) && indexes.indexes.length > 0, 'Composite indexes are required');

const indexedCollections = new Set(indexes.indexes.map((index) => index.collectionGroup));
for (const collection of ['trees', 'telemetry', 'adoptions', 'zoneAssignments', 'users']) {
  assert.ok(indexedCollections.has(collection), `Missing composite indexes for ${collection}`);
}

for (const index of indexes.indexes) {
  assert.equal(index.queryScope, 'COLLECTION');
  assert.ok(Array.isArray(index.fields) && index.fields.length >= 2, 'Each index needs at least two fields');
  for (const field of index.fields) {
    assert.equal(typeof field.fieldPath, 'string');
    assert.ok(['ASCENDING', 'DESCENDING'].includes(field.order));
  }
}

const hasExactFields = (index, expected) => index.fields.length === expected.length
  && expected.every(([fieldPath, order]) => index.fields.some((field) => field.fieldPath === fieldPath && field.order === order));

const telemetryIndexes = indexes.indexes.filter((index) => index.collectionGroup === 'telemetry');
assert.ok(
  telemetryIndexes.some((index) => hasExactFields(index, [
    ['monitoringZoneId', 'ASCENDING'],
    ['deviceId', 'ASCENDING'],
    ['validationStatus', 'ASCENDING'],
    ['sensorTimestamp', 'DESCENDING'],
  ])),
  'firestore.indexes.json must declare the telemetry latest composite index',
);
assert.ok(
  telemetryIndexes.some((index) => hasExactFields(index, [
    ['monitoringZoneId', 'ASCENDING'],
    ['validationStatus', 'ASCENDING'],
    ['sensorTimestamp', 'ASCENDING'],
  ])),
  'Zone monitoring history requires a telemetry index on monitoringZoneId, validationStatus, sensorTimestamp ASCENDING',
);
assert.ok(
  telemetryIndexes.some((index) => hasExactFields(index, [
    ['deviceId', 'ASCENDING'],
    ['idempotencyKey', 'ASCENDING'],
  ])),
  'Idempotent ingestion requires a telemetry index on deviceId and idempotencyKey',
);

console.log('Firebase rules and index configuration tests passed.');
