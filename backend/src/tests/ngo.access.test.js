import assert from 'node:assert/strict';
import { createApp } from '../app.js';
import { firebaseAdminAuth } from '../config/firebase.js';
import { authService } from '../services/auth.service.js';
import { deviceService } from '../services/device.service.js';

const adminAuth = firebaseAdminAuth();
const originalVerifyIdToken = adminAuth.verifyIdToken;
const originalAuthenticate = authService.authenticateFirebaseToken;
const originalGetAllDevices = deviceService.getAllDevices;

let stubUser = null;
let requestedOrganizationId = null;

adminAuth.verifyIdToken = async () => ({
  uid: `stub-${stubUser.id}`,
  email: `${stubUser.id}@example.test`,
});
authService.authenticateFirebaseToken = async () => ({ user: { ...stubUser, status: 'ACTIVE' }, claims: {} });
deviceService.getAllDevices = async (organizationId) => {
  requestedOrganizationId = organizationId;
  return { items: [], total: 0, page: 1, limit: 100, pages: 0 };
};

const server = createApp().listen(0);
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}`;

const request = (path) => fetch(`${baseUrl}${path}`, { headers: { Authorization: 'Bearer stub-token' } });
const setUser = (user) => { stubUser = user; requestedOrganizationId = null; };

try {
  setUser({ id: 'adopter', role: 'ADOPTER', organizationId: null });
  const adopterDevices = await request('/api/v1/devices');
  assert.equal(adopterDevices.status, 403, 'Adopters must not list NGO devices');
  assert.equal((await adopterDevices.json()).error.code, 'FORBIDDEN');

  const adopterZones = await request('/api/v1/monitoring-zones');
  assert.equal(adopterZones.status, 403, 'Adopters must not list monitoring zones');

  const adopterOrganizations = await request('/api/v1/organizations');
  assert.equal(adopterOrganizations.status, 403, 'Adopters must not list organizations');

  setUser({ id: 'ngo-without-org', role: 'NGO', organizationId: null });
  const unlinkedNgoDevices = await request('/api/v1/devices');
  assert.equal(unlinkedNgoDevices.status, 403, 'An NGO without an organization must be denied');
  assert.equal((await unlinkedNgoDevices.json()).error.code, 'ORGANIZATION_ACCESS_DENIED');

  setUser({ id: 'government', role: 'GOVERNMENT', organizationId: null });
  const governmentDevices = await request('/api/v1/devices');
  assert.equal(governmentDevices.status, 200, 'Government accounts may list all devices');
  assert.equal(requestedOrganizationId, null, 'Government listings must not be organization-filtered');

  setUser({ id: 'admin', role: 'ADMIN', organizationId: null });
  const adminDevices = await request('/api/v1/devices');
  assert.equal(adminDevices.status, 200, 'Admins are superusers for NGO routes');

  setUser({ id: 'ngo', role: 'NGO', organizationId: 'org-ngo-01' });
  const ngoDevices = await request('/api/v1/devices');
  assert.equal(ngoDevices.status, 200, 'An NGO with an organization may list its devices');
  assert.equal(requestedOrganizationId, 'org-ngo-01', 'NGO device listings must be scoped to their organization');

  setUser({ id: 'ngo', role: 'NGO', organizationId: 'org-ngo-01' });
  const crossOrg = await request('/api/v1/devices?organizationId=org-gov-01');
  assert.equal(crossOrg.status, 403, 'An NGO must not request another organization’s devices');

  console.log('NGO dashboard access-control tests passed.');
} finally {
  adminAuth.verifyIdToken = originalVerifyIdToken;
  authService.authenticateFirebaseToken = originalAuthenticate;
  deviceService.getAllDevices = originalGetAllDevices;
  await new Promise((resolve) => server.close(resolve));
}
