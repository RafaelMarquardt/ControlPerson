import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { loadConfig } from './config/env.js';
import { createDatabase } from './database/prisma.js';

const config = loadConfig();
const db = createDatabase(config.DATABASE_URL);
const frontend = fileURLToPath(new URL('../../web/dist/', import.meta.url));
await db.$connect();
const app = createApp({ db, config, staticDir: existsSync(frontend) ? frontend : undefined });
const server = app.listen(config.PORT, '0.0.0.0', () => console.log(`ControlPerson API na porta ${config.PORT}`));
function shutdown() {
  const timeout = setTimeout(() => process.exit(1), 10000);
  timeout.unref();
  server.close(async () => {
    await db.$disconnect();
    clearTimeout(timeout);
    process.exit(0);
  });
}
process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
