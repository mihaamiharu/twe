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
import { createVouchersRoutes } from './routes/vouchers';
import { createWalletRoutes } from './routes/wallet';
import type { AppEnv } from './types';
import { jsonError } from './validation';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
};

function escapeHtmlAttr(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
}

function serveStaticUnderRoots(
  roots: string[],
  relativeSubPath: string,
  cacheControl: string,
): Response | null {
  if (!relativeSubPath || relativeSubPath.includes('\0')) {
    return null;
  }

  for (const rootDir of roots) {
    const resolvedRoot = path.resolve(rootDir);
    const normalizedRoot = resolvedRoot + path.sep;
    const resolvedFile = path.resolve(resolvedRoot, relativeSubPath);
    if (!resolvedFile.startsWith(normalizedRoot)) {
      return null;
    }
    if (fs.existsSync(resolvedFile) && fs.statSync(resolvedFile).isFile()) {
      const ext = path.extname(resolvedFile).toLowerCase();
      const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
      return new Response(Bun.file(resolvedFile), {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Cache-Control': cacheControl,
        },
      });
    }
  }

  return null;
}

export interface CreateAppOptions {
  clientDistDir?: string;
}

export function createApp(db: Database, options: CreateAppOptions = {}): Hono<AppEnv> {
  const app = new Hono<AppEnv>();
  const clientDistDir = options.clientDistDir ?? path.resolve(import.meta.dir, '../../dist/client');
  const publicImagesDir = path.resolve(import.meta.dir, '../client/public/images');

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
    const res = serveStaticUnderRoots([clientDistDir], relativePath, 'public, max-age=31536000, immutable');
    return res ?? c.notFound();
  });

  // Static space images (/images/*): prefer built dist/client/images, fallback to src/client/public/images
  app.get('/images/*', (c) => {
    let decodedPathname: string;
    try {
      decodedPathname = decodeURIComponent(new URL(c.req.url).pathname);
    } catch {
      return c.notFound();
    }
    if (!decodedPathname.startsWith('/images/')) {
      return c.notFound();
    }
    const subPath = decodedPathname.slice('/images/'.length);
    const res = serveStaticUnderRoots(
      [path.join(clientDistDir, 'images'), publicImagesDir],
      subPath,
      'public, max-age=86400',
    );
    return res ?? c.notFound();
  });

  // Mount API routes (with content negotiation on GET /spaces, /spaces/:id & GET /bookings)
  app.route('/', createSystemRoutes(db));
  app.route('/', createAuthRoutes(db));
  app.route('/', createSpacesRoutes(db, serveSpa));
  app.route('/', createVouchersRoutes(db));
  app.route('/', createBookingsRoutes(db, serveSpa));
  app.route('/', createWalletRoutes(db));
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
