import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (relativePath) => readFileSync(new URL(relativePath, import.meta.url), 'utf8');

const dashboard = read('../src/routes/pages/NgoDashboardPage.jsx');

assert.match(dashboard, /queryKey: \['ngo-trees', organizationId\]/, 'Tree query keys must be scoped to the organization');
assert.match(dashboard, /queryKey: \['ngo-zones', organizationId\]/, 'Zone query keys must be scoped to the organization');
assert.match(dashboard, /queryKey: \['ngo-devices', organizationId\]/, 'Device query keys must be scoped to the organization');
assert.match(dashboard, /enabled: organizationReady/, 'Operations must not load before the organization profile resolves');
assert.match(dashboard, /Organization profile required/, 'An NGO without an organization must see onboarding guidance');
assert.match(dashboard, /Check again/, 'Onboarding must offer a retry action');
assert.match(dashboard, /Organization profile unavailable/, 'A missing organization document must be handled gracefully');
assert.match(dashboard, /failures\.forEach\(\(\{ query \}\) => query\.refetch\(\)\)/, 'Try again must only retry the failed requests');
assert.match(dashboard, /\[ngo-dashboard\] data load failed/, 'Data failures must be logged for diagnostics');
assert.match(dashboard, /No operations yet/, 'An empty organization must see an empty state');

const forbiddenDiagnostics = dashboard.match(/console\.(?:error|warn|log)\([\s\S]*?\);/g) || [];
for (const statement of forbiddenDiagnostics) {
  assert.doesNotMatch(statement, /token|password|authorization|secret|apiKey/i, 'Diagnostics must not include credentials');
}

console.log('NGO dashboard regression tests passed.');
