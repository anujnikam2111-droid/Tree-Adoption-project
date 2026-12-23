import { createApp } from './app.js';
import { CONFIG } from './config/constants.js';
import { connectDatabase, disconnectDatabase } from './database/firestore.js';

const app = createApp();

let server;

const start = async () => {
  try {
    await connectDatabase();
    console.info('[Server] Firebase connected');
    server = app.listen(CONFIG.PORT, () => {
      console.info(`[Server] Listening on http://localhost:${CONFIG.PORT}`);
    });
  } catch (error) {
    console.error(`[Server] Firebase connection failed: ${error.message}`);
    console.error(`[Server] Verify FIREBASE_SERVICE_ACCOUNT_PATH and Firebase configuration.`);
    process.exitCode = 1;
  }
};

const shutdown = async (signal) => {
  console.info(`[Server] ${signal} received; shutting down`);
  if (!server) {
    await disconnectDatabase();
    return;
  }
  server.close(async () => {
    await disconnectDatabase();
    process.exit(0);
  });
};

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));

await start();

export default server;
