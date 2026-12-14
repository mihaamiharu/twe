import type { Database } from 'bun:sqlite';
import { Hono } from 'hono';
import { resetSandbox } from '../db';
import { buildOpenApiSpec, renderSwaggerHtml } from '../openapi';
import type { AppEnv } from '../types';

export function createSystemRoutes(db: Database): Hono<AppEnv> {
  const routes = new Hono<AppEnv>();

  routes.get('/health', (c) => {
    return c.json({ status: 'ok' }, 200);
  });

  routes.get('/openapi.json', (c) => {
    const url = new URL(c.req.url);
    return c.json(buildOpenApiSpec(url.origin), 200);
  });

  routes.get('/docs', (c) => {
    return c.html(renderSwaggerHtml(), 200);
  });

  routes.post('/testing/reset', async (c) => {
    const sandboxId = c.get('sandboxId');
    await resetSandbox(db, sandboxId);
    return c.json({ sandboxId, reset: true }, 200);
  });

  return routes;
}
