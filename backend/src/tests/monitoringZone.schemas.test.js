import assert from 'node:assert/strict';
import { CreateMonitoringZoneSchema, AssignZoneDeviceSchema, ZoneTreeMembershipSchema } from '../schemas/monitoringZone.schemas.js';

const zone = CreateMonitoringZoneSchema.parse({
  zoneCode: 'ZONE-001',
  name: 'North Grove',
  description: 'Shared environmental monitoring area',
  organizationId: 'org-ngo-01',
  coordinates: [72.8, 19.0],
  radiusMeters: 250,
  expectedReportingInterval: 60,
});
assert.deepEqual(zone.coordinates, [72.8, 19.0]);
assert.equal(zone.organizationId, 'org-ngo-01');
assert.deepEqual(AssignZoneDeviceSchema.parse({ deviceId: 'ESP32-001' }), { deviceId: 'ESP32-001' });
assert.deepEqual(ZoneTreeMembershipSchema.parse({
  treeIds: ['GR-SD-2024-001', 'GR-SD-2024-002'],
}).treeIds.length, 2);
assert.throws(() => ZoneTreeMembershipSchema.parse({ treeIds: ['trees/GR-SD-2024-001'] }));
assert.throws(() => ZoneTreeMembershipSchema.parse({ treeIds: ['..'] }));
assert.throws(() => CreateMonitoringZoneSchema.parse({
  zoneCode: 'ZONE-002',
  name: 'Invalid',
  coordinates: [200, 95],
}));

console.log('Monitoring zone validation schema tests passed.');
