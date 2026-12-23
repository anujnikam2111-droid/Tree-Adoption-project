export const openapi = {
  openapi: '3.0.3',
  info: { title: 'GreenRoots API', version: '1.0.0', description: 'Tree adoption and shared monitoring-zone telemetry API.' },
  servers: [{ url: '/api/v1' }],
  tags: [
    { name: 'Authentication' }, { name: 'Trees' }, { name: 'Adoptions' },
    { name: 'Monitoring zones' }, { name: 'Devices' }, { name: 'Telemetry' }, { name: 'Health' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      deviceApiKey: { type: 'apiKey', in: 'header', name: 'x-device-api-key' },
    },
    schemas: {
      Error: { type: 'object', properties: { error: { type: 'object', properties: { code: { type: 'string' }, message: { type: 'string' }, requestId: { type: 'string' } } } } },
      RefreshResponse: { type: 'object', properties: { accessToken: { type: 'string' }, refreshToken: { type: 'string' }, user: { type: 'object' } } },
      Telemetry: {
        type: 'object', required: ['deviceId', 'timestamp', 'airQuality', 'payloadId'],
        properties: {
          deviceId: { type: 'string', example: 'ESP32-001' }, payloadId: { type: 'string' },
          timestamp: { type: 'string', format: 'date-time', example: '2026-10-30T00:47:28+05:30' },
          oxygen: { type: 'object', description: 'Optional legacy reading; not required for stations without an oxygen sensor.', properties: { value: { type: 'number' }, unit: { type: 'string', example: '%' } } },
          airQuality: { type: 'object', properties: { value: { type: 'number' }, metric: { type: 'string', example: 'MQ135_RAW_ADC' }, unit: { type: 'string', example: 'ADC' } } },
          temperature: { type: 'object', properties: { value: { type: 'number', example: 31.8 }, unit: { type: 'string', example: 'C' } } },
          humidity: { type: 'object', properties: { value: { type: 'number', example: 52 }, unit: { type: 'string', example: '%' } } },
        },
      },
    },
  },
  paths: {
    '/auth/register': { post: { tags: ['Authentication'], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object' } } } }, responses: { 201: { description: 'Registered' }, 400: { $ref: '#/components/responses/BadRequest' } } } },
    '/auth/login': { post: { tags: ['Authentication'], responses: { 200: { description: 'Authenticated', content: { 'application/json': { schema: { $ref: '#/components/schemas/RefreshResponse' } } } }, 401: { description: 'Invalid credentials' } } } },
    '/auth/refresh': { post: { tags: ['Authentication'], responses: { 200: { description: 'Rotated access and refresh tokens' }, 401: { description: 'Invalid or reused refresh token' } } } },
    '/auth/logout': { post: { tags: ['Authentication'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'Signed out' } } } },
    '/auth/me': { get: { tags: ['Authentication'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'Current user' } } } },
    '/trees': { get: { tags: ['Trees'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'Trees' } } }, post: { tags: ['Trees'], security: [{ bearerAuth: [] }], responses: { 201: { description: 'Tree created' } } } },
    '/trees/{treeId}/monitoring': { get: { tags: ['Trees'], security: [{ bearerAuth: [] }], parameters: [{ name: 'treeId', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Latest shared zone monitoring' } } } },
    '/trees/{treeId}/monitoring/history': { get: { tags: ['Trees'], security: [{ bearerAuth: [] }], parameters: [{ name: 'treeId', in: 'path', required: true, schema: { type: 'string' } }, { name: 'interval', in: 'query', schema: { type: 'string', enum: ['24h', '7d', '30d'] } }, { name: 'from', in: 'query', schema: { type: 'string', format: 'date-time' } }, { name: 'to', in: 'query', schema: { type: 'string', format: 'date-time' } }], responses: { 200: { description: 'Chronological historical readings' } } } },
    '/trees/{treeId}/adopt': { post: { tags: ['Adoptions'], security: [{ bearerAuth: [] }], responses: { 201: { description: 'Adopted' }, 409: { description: 'Conflict' } } } },
    '/adoptions': { get: { tags: ['Adoptions'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'Adoptions' } } } },
    '/monitoring-zones': { get: { tags: ['Monitoring zones'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'Zones' } } }, post: { tags: ['Monitoring zones'], security: [{ bearerAuth: [] }], responses: { 201: { description: 'Zone created' } } } },
    '/monitoring-zones/{zoneId}/monitoring': { get: { tags: ['Monitoring zones'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'Latest zone reading' } } } },
    '/monitoring-zones/{zoneId}/monitoring/history': { get: { tags: ['Monitoring zones'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'Chronological historical readings' } } } },
    '/devices': { get: { tags: ['Devices'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'Devices' } } }, post: { tags: ['Devices'], security: [{ bearerAuth: [] }], responses: { 201: { description: 'Device registered' } } } },
    '/telemetry': { post: { tags: ['Telemetry'], security: [{ deviceApiKey: [] }], requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/Telemetry' } } } }, responses: { 201: { description: 'Accepted' }, 401: { description: 'Invalid device credentials' }, 422: { description: 'Invalid telemetry' } } } },
  },
};

openapi.components.responses = {
  BadRequest: { description: 'Validation error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
};
