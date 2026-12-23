import assert from 'node:assert/strict';
import { paginateZoneRows } from '../repositories/monitoringZone.repository.js';

const rows = [
  { _id: 'zone-c', id: 'zone-c', name: 'Canopy', zoneCode: 'ZONE-C03' },
  { _id: 'zone-a', id: 'zone-a', name: 'Alpha', zoneCode: 'ZONE-A01' },
  { _id: 'zone-b', id: 'zone-b', name: 'Beta', zoneCode: 'ZONE-B02' },
];

const firstPage = paginateZoneRows(rows, { page: 1, limit: 2 });
assert.deepEqual(firstPage.items.map((zone) => zone.id), ['zone-a', 'zone-b'], 'Zone list must be sorted by name');
assert.equal(firstPage.total, 3);
assert.equal(firstPage.pages, 2);

const secondPage = paginateZoneRows(rows, { page: 2, limit: 2 });
assert.deepEqual(secondPage.items.map((zone) => zone.id), ['zone-c']);
assert.equal(secondPage.total, 3);

const byCode = paginateZoneRows(rows, { page: 1, limit: 10, search: 'zone-b02' });
assert.deepEqual(byCode.items.map((zone) => zone.id), ['zone-b'], 'Search must match zoneCode');
assert.equal(byCode.total, 1);

const empty = paginateZoneRows([], { page: 1, limit: 10 });
assert.deepEqual(empty.items, [], 'A zone with no matches must return an empty page');
assert.equal(empty.total, 0);
assert.equal(empty.pages, 0);

console.log('Monitoring zone listing tests passed.');
