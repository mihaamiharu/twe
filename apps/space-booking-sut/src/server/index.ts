import path from 'node:path';
import { createApp } from './app';
import { createDatabase, pruneStaleSandboxes } from './db';

const host = process.env.HOST?.trim() || '0.0.0.0';
const port = Number.parseInt(process.env.PORT ?? '4000', 10);
const dbPath = process.env.DATABASE_PATH ?? path.resolve(import.meta.dir, '../../data/sut.sqlite');
const ttlHours = Number.parseInt(process.env.SANDBOX_TTL_HOURS ?? '24', 10);
const clientDistDir = path.resolve(import.meta.dir, '../../dist/client');

const db = createDatabase(dbPath);
const app = createApp(db, { clientDistDir });

const server = Bun.serve({
  hostname: host,
  port,
  fetch: app.fetch,
});

let pruneTimer: ReturnType<typeof setInterval> | undefined;
if (Number.isFinite(ttlHours) && ttlHours > 0) {
  const prunedOnBoot = pruneStaleSandboxes(db, ttlHours);
  if (prunedOnBoot > 0) {
    console.log(`[cleanup] Menghapus ${prunedOnBoot} sandbox kedaluwarsa (> ${ttlHours} jam).`);
  }
  pruneTimer = setInterval(() => {
    try {
      const pruned = pruneStaleSandboxes(db, ttlHours);
      if (pruned > 0) {
        console.log(`[cleanup] Menghapus ${pruned} sandbox kedaluwarsa (> ${ttlHours} jam).`);
      }
    } catch (error) {
      console.error('[cleanup] Gagal membersihkan sandbox kedaluwarsa:', error);
    }
  }, 60 * 60 * 1000);
  pruneTimer.unref();
}

let shuttingDown = false;
async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[server] Menerima ${signal}, menghentikan server dengan aman...`);
  if (pruneTimer) {
    clearInterval(pruneTimer);
  }
  await server.stop(true);
  db.close();
  process.exit(0);
}

process.on('SIGINT', () => {
  void shutdown('SIGINT');
});
process.on('SIGTERM', () => {
  void shutdown('SIGTERM');
});

console.log(`TWE Labs — Space Booking SUT berjalan di http://${host}:${server.port}`);
console.log(`- Swagger UI : http://localhost:${server.port}/docs`);
console.log(`- OpenAPI    : http://localhost:${server.port}/openapi.json`);
console.log(`- Web UI     : http://localhost:${server.port}/spaces`);
