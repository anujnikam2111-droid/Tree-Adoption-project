import { getDatabaseReadiness } from '../database/firestore.js';
import { successResponse } from '../utils/apiResponse.js';

export const health = (req, res) => successResponse(res, {
  status: 'ok',
  service: 'greenroots-backend',
  timestamp: new Date().toISOString(),
});

export const readiness = (req, res) => {
  const database = getDatabaseReadiness();
  const ready = database.connected;
  return successResponse(res, {
    status: ready ? 'ready' : 'not_ready',
    service: 'greenroots-backend',
    checks: { database },
    timestamp: new Date().toISOString(),
  }, { statusCode: ready ? 200 : 503 });
};
