import assert from 'node:assert/strict';
import { createApp } from '../app.js';

const server = createApp().listen(0);
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}`;

const request = (path, headers = {}) => fetch(`${baseUrl}${path}`, { headers });

try {
  const unauthenticated = await request('/api/v1/devices');
  assert.equal(unauthenticated.status, 401);
  assert.equal((await unauthenticated.json()).error.code, 'AUTHENTICATION_REQUIRED');

  const spoofedRole = await request('/api/v1/devices', {
    'x-user-role': 'GOVERNMENT',
    'x-user-id': 'government-user',
  });
  assert.equal(spoofedRole.status, 401);
  assert.equal((await spoofedRole.json()).error.code, 'AUTHENTICATION_REQUIRED');

  const missingToken = await request('/api/v1/auth/me');
  assert.equal(missingToken.status, 401);

  const invalidToken = await request('/api/v1/auth/me', { authorization: 'Bearer forged-token' });
  assert.equal(invalidToken.status, 401);
  assert.equal((await invalidToken.json()).error.code, 'INVALID_TOKEN');

  const invalidRegistration = await fetch(`${baseUrl}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'bad', password: 'short', displayName: '' }),
  });
  assert.equal(invalidRegistration.status, 400);
  assert.equal((await invalidRegistration.json()).error.code, 'VALIDATION_ERROR');

  const ngoSelfRegistration = await fetch(`${baseUrl}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      email: `ngo-${Date.now()}@example.test`,
      password: 'StrongPassword!123',
      displayName: 'Untrusted NGO',
      role: 'NGO',
      organizationId: 'org-ngo-01',
    }),
  });
  assert.equal(ngoSelfRegistration.status, 410);
  assert.equal((await ngoSelfRegistration.json()).error.code, 'USE_FIREBASE_AUTH');

  const unauthenticatedTreeMutation = await fetch(`${baseUrl}/api/v1/trees`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      treeCode: 'TREE-UNAUTHORIZED',
      speciesId: 'species-1',
      speciesName: 'Test tree',
    }),
  });
  assert.equal(unauthenticatedTreeMutation.status, 401);
  assert.equal((await unauthenticatedTreeMutation.json()).error.code, 'AUTHENTICATION_REQUIRED');

  const unauthenticatedOrganizations = await request('/api/v1/organizations');
  assert.equal(unauthenticatedOrganizations.status, 401);

  console.log('Authentication and role-escalation tests passed.');
} finally {
  await new Promise((resolve) => server.close(resolve));
}
