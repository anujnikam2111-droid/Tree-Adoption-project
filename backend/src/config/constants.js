import { ENV } from './env.js';

export const CONFIG = {
  PORT: ENV.PORT,
  NODE_ENV: ENV.NODE_ENV,

  // Sensor Validation Ranges
  SENSOR_LIMITS: {
    OXYGEN: {
      MIN: 15.0,
      MAX: 25.0,
      UNIT: '%',
    },
    AIR_QUALITY: {
      MIN: 0,
      MAX: 500,
      METRIC: 'AQI_US',
      UNIT: 'AQI',
    },
    TEMPERATURE: {
      MIN: -10,
      MAX: 60,
      UNIT: '°C',
    },
    HUMIDITY: {
      MIN: 0,
      MAX: 100,
      UNIT: '%',
    },
  },

  // Telemetry & Device Intervals (in seconds)
  DEFAULT_EXPECTED_INTERVAL_SEC: 60,
  ONLINE_MULTIPLIER: 2.5,   // If interval=60s, up to 150s is Online
  OFFLINE_MULTIPLIER: 5.0,  // If interval=60s, up to 300s is Stale, >300s is Offline

  // Roles
  ROLES: {
    ADOPTER: 'ADOPTER',
    NGO: 'NGO',
    GOVERNMENT: 'GOVERNMENT',
    ADMIN: 'ADMIN',
  },
};
