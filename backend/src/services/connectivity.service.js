import { ENV } from '../config/env.js';

export const getConnectivityStatus = (device, expectedReportingInterval, now = new Date()) => {
  const intervalSeconds = Number(expectedReportingInterval);
  if (!Number.isFinite(intervalSeconds) || intervalSeconds <= 0) {
    throw new Error('A positive expected reporting interval is required.');
  }

  const onlineAfterSeconds = intervalSeconds * ENV.DEVICE_ONLINE_INTERVAL_MULTIPLIER;
  const offlineAfterSeconds = intervalSeconds * ENV.DEVICE_OFFLINE_INTERVAL_MULTIPLIER;
  const lastSeenAt = device?.lastSeenAt ? new Date(device.lastSeenAt) : null;
  const elapsedSeconds = lastSeenAt
    ? Math.max(0, (now.getTime() - lastSeenAt.getTime()) / 1000)
    : null;

  let status = 'NO_DATA';
  if (elapsedSeconds !== null) {
    if (elapsedSeconds <= onlineAfterSeconds) status = 'ONLINE';
    else if (elapsedSeconds <= offlineAfterSeconds) status = 'STALE';
    else status = 'OFFLINE';
  }

  return {
    status,
    lastSeenAt,
    elapsedSeconds,
    expectedReportingInterval: intervalSeconds,
    thresholds: { onlineAfterSeconds, offlineAfterSeconds },
  };
};
