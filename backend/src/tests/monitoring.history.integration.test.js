import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../app.js';

const request = (server, path) => new Promise((resolve, reject) => {
  const address = server.address();
  const req = http.get({ hostname: '127.0.0.1', port: address.port, path }, (res) => {
    res.resume();
    res.on('end', () => resolve(res.statusCode));
  });
  req.on('error', reject);
});

const server = createApp().listen(0);
try {
  assert.equal(await request(server, '/api/v1/trees/TREE-001/monitoring/history?interval=24h'), 401);
  assert.equal(await request(server, '/api/v1/monitoring-zones/ZONE-001/monitoring/history?interval=7d'), 401);
  console.log('Historical monitoring route integration tests passed.');
} finally {
  await new Promise((resolve) => server.close(resolve));
}
