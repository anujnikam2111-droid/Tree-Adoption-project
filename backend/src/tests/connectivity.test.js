import assert from 'node:assert/strict';
import { getConnectivityStatus } from '../services/connectivity.service.js';

const now = new Date('2026-10-07T00:00:00.000Z');
const interval = 60;

assert.equal(getConnectivityStatus({ lastSeenAt: new Date(now - 60 * 1000) }, interval, now).status, 'ONLINE');
assert.equal(getConnectivityStatus({ lastSeenAt: new Date(now - 3 * 60 * 1000) }, interval, now).status, 'STALE');
assert.equal(getConnectivityStatus({ lastSeenAt: new Date(now - 6 * 60 * 1000) }, interval, now).status, 'OFFLINE');
assert.equal(getConnectivityStatus({ lastSeenAt: null }, interval, now).status, 'NO_DATA');

const recovered = getConnectivityStatus({ lastSeenAt: now }, interval, now);
assert.equal(recovered.status, 'ONLINE');
assert.equal(recovered.expectedReportingInterval, interval);
assert.equal(recovered.thresholds.onlineAfterSeconds, 150);
assert.equal(recovered.thresholds.offlineAfterSeconds, 300);

console.log('Device connectivity status tests passed.');
