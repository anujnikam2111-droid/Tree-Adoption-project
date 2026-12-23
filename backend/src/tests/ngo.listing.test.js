import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { paginateTreeRows } from '../repositories/tree.repository.js';
import { paginateDeviceRows } from '../services/device.service.js';

const here = path.dirname(fileURLToPath(import.meta.url));

const trees = [
  { id: 'tree-b', treeCode: 'GR-002', speciesName: 'Neem', plantationDate: '2026-02-01T00:00:00.000Z' },
  { id: 'tree-c', treeCode: 'GR-003', speciesName: 'Banyan', plantationDate: '2026-03-01T00:00:00.000Z' },
  { id: 'tree-a', treeCode: 'GR-001', speciesName: 'Mango', plantationDate: '2026-01-01T00:00:00.000Z' },
];

const newest = paginateTreeRows(trees, { page: 1, limit: 2, sort: 'newest' });
assert.deepEqual(newest.items.map((tree) => tree.id), ['tree-c', 'tree-b'], 'Default ordering must be newest first');
assert.equal(newest.total, 3);
assert.equal(newest.pages, 2);

const secondPage = paginateTreeRows(trees, { page: 2, limit: 2, sort: 'newest' });
assert.deepEqual(secondPage.items.map((tree) => tree.id), ['tree-a']);

const oldest = paginateTreeRows(trees, { page: 1, limit: 10, sort: 'oldest' });
assert.deepEqual(oldest.items.map((tree) => tree.id), ['tree-a', 'tree-b', 'tree-c']);

const species = paginateTreeRows(trees, { page: 1, limit: 10, sort: 'species' });
assert.deepEqual(species.items.map((tree) => tree.id), ['tree-c', 'tree-a', 'tree-b'], 'Species sort must be alphabetical');

const byCode = paginateTreeRows(trees, { page: 1, limit: 10, search: 'gr-002' });
assert.deepEqual(byCode.items.map((tree) => tree.id), ['tree-b'], 'Search must match treeCode');
const bySpecies = paginateTreeRows(trees, { page: 1, limit: 10, search: 'banyan' });
assert.deepEqual(bySpecies.items.map((tree) => tree.id), ['tree-c'], 'Search must match speciesName');

const emptyTrees = paginateTreeRows([], { page: 1, limit: 10 });
assert.deepEqual(emptyTrees.items, [], 'An organization without trees must return an empty page');
assert.equal(emptyTrees.total, 0);
assert.equal(emptyTrees.pages, 0);
assert.equal(emptyTrees.scanLimited, false);

const devices = [
  { id: 'dev-b', deviceId: 'ESP32-002', computedStatus: 'OFFLINE' },
  { id: 'dev-a', deviceId: 'ESP32-001', computedStatus: 'ONLINE' },
];

const devicePage = paginateDeviceRows(devices, { page: 1, limit: 10 });
assert.deepEqual(devicePage.items.map((device) => device.deviceId), ['ESP32-001', 'ESP32-002'], 'Devices must be sorted by deviceId');
assert.equal(devicePage.total, 2);
assert.equal(devicePage.pages, 1);

const devicePageTwo = paginateDeviceRows(devices, { page: 2, limit: 1 });
assert.deepEqual(devicePageTwo.items.map((device) => device.deviceId), ['ESP32-002']);

const emptyDevices = paginateDeviceRows([], { page: 1, limit: 10 });
assert.deepEqual(emptyDevices.items, [], 'An organization without devices must return an empty page');
assert.equal(emptyDevices.total, 0);

const treeSource = fs.readFileSync(path.join(here, '../repositories/tree.repository.js'), 'utf8');
assert.doesNotMatch(treeSource, /\.orderBy\(/, 'Tree listings must not depend on composite indexes');
assert.doesNotMatch(treeSource, /\.count\(\)/, 'Tree listings must not issue a separate count query');

const deviceSource = fs.readFileSync(path.join(here, '../services/device.service.js'), 'utf8');
assert.doesNotMatch(deviceSource, /\.orderBy\(/, 'Device listings must not depend on composite indexes');

console.log('NGO organization listing tests passed.');
