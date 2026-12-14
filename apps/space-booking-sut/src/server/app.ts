import type { Database } from 'bun:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { Hono, type Context } from 'hono';
import { createSandboxMiddleware, wantsHtml } from './middleware';
import { createAuthRoutes } from './routes/auth';
import { createBookingsRoutes } from './routes/bookings';
import { createNotificationsRoutes } from './routes/notifications';
import { createSpacesRoutes } from './routes/spaces';
import { createSystemRoutes } from './routes/system';
import type { AppEnv } from './types';
import { jsonError } from './validation';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
};

function escapeHtmlAttr(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
}

export interface CreateAppOptions {
  clientDistDir?: string;
}

export function createApp(db: Database, options: CreateAppOptions = {}): Hono<AppEnv> {
  const app = new Hono<AppEnv>();
  const clientDistDir = options.clientDistDir ?? path.resolve(import.meta.dir, '../../dist/client');

  const serveSpa = (c: Context<AppEnv>): Response => {
    const indexPath = path.join(clientDistDir, 'index.html');
    if (!fs.existsSync(indexPath)) {
      return c.html(
        '<!doctype html><html lang="id"><body><h1>Web UI belum di-build</h1><p>Jalankan <code>bun run build</code> terlebih dahulu.</p></body></html>',
        503,
      );
    }

    const rawHtml = fs.readFileSync(indexPath, 'utf8');
    const sandboxId = c.get('sandboxId');
    const metaTag = `<meta name="twe-sandbox-id" content="${escapeHtmlAttr(sandboxId)}" />`;
    const html = rawHtml.includes('</head>')
      ? rawHtml.replace('</head>', `  ${metaTag}\n  </head>`)
      : `${metaTag}${rawHtml}`;

    return new Response(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'X-Sandbox-Id': sandboxId,
      },
    });
  };

  app.use('*', createSandboxMiddleware(db));

  // Static Vite build assets (/assets/*)
  app.get('/assets/*', (c) => {
    const reqPath = new URL(c.req.url).pathname;
    const relativePath = reqPath.replace(/^\/+/, '');
    const resolved = path.resolve(clientDistDir, relativePath);
    const normalizedRoot = path.resolve(clientDistDir) + path.sep;
    if (!resolved.startsWith(normalizedRoot) || !fs.existsSync(resolved)) {
      return c.notFound();
    }
    const ext = path.extname(resolved).toLowerCase();
    const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
    const file = Bun.file(resolved);
    return new Response(file, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  });

  // Mount API routes (with content negotiation on GET /spaces & GET /bookings)
  app.route('/', createSystemRoutes(db));
  app.route('/', createAuthRoutes(db));
  app.route('/', createSpacesRoutes(db, serveSpa));
  app.route('/', createBookingsRoutes(db, serveSpa));
  app.route('/', createNotificationsRoutes(db));

  // SPA UI-only routes
  for (const uiPath of ['/', '/login', '/register', '/approvals']) {
    app.get(uiPath, (c) => serveSpa(c));
  }

  // Fallback 404
  app.notFound((c) => {
    if (c.req.method === 'GET' && wantsHtml(c.req.raw)) {
      return serveSpa(c);
    }
    return jsonError(c, 404, 'Endpoint tidak ditemukan.');
  });

  // Global error handler
  app.onError((err, c) => {
    console.error('[SUT Server Error]', err);
    return jsonError(c, 500, 'Terjadi kesalahan internal pada server.');
  });

  return app;
}
