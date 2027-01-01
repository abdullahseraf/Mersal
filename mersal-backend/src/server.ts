import { createApp } from './app';
import { env } from './config/env';
import { connectDatabase, disconnectDatabase } from './db/prisma';

async function main() {
  await connectDatabase();
  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`🚀 Mersal Backend listening on http://localhost:${env.port}`);
  });

  const shutdown = async () => {
    const forceCloseTimer = setTimeout(() => {
      server.closeAllConnections?.();
    }, 10_000);
    forceCloseTimer.unref();

    server.close(async () => {
      clearTimeout(forceCloseTimer);
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('Failed to start Mersal Backend:', err);
  process.exit(1);
});
