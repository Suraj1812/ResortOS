import type { Redis } from '@upstash/redis';
import { Router } from 'express';
import { PROPERTIES } from '#domain';
export function diagnosticsRoutes(redis: Redis | null) {
  const router = Router();
  router.get('/health', (_request, response) =>
    response.json({
      status: 'ok',
      database: redis ? 'upstash' : process.env['VERCEL'] ? 'unavailable' : 'sqlite-local',
      properties: PROPERTIES.length,
      mode: 'demo',
      time: new Date().toISOString(),
    }),
  );
  router.get('/render-inspect', async (request, response) => {
    const path = typeof request.query['path'] === 'string' ? request.query['path'] : '';
    if (!['/', '/property/kapalua-ocean-house'].includes(path))
      return response.status(400).json({ error: 'Unsupported route.' });
    const origin =
      process.env['PUBLIC_ORIGIN'] ||
      (process.env['VERCEL_URL']
        ? 'https://' + process.env['VERCEL_URL']
        : 'http://localhost:4000');
    try {
      const result = await fetch(origin + path, {
        headers: { 'User-Agent': 'GPTBot ResortOS Inspector' },
        signal: AbortSignal.timeout(10000),
      });
      const html = await result.text();
      return response.json({
        status: result.status,
        audience: result.headers.get('x-render-audience'),
        cache: result.headers.get('cache-control'),
        bytes: Buffer.byteLength(html),
        containsProperty: html.includes('Kapalua Ocean House'),
        containsHydration: html.includes('ngh='),
        headings: [...html.matchAll(/<h[12][^>]*>(.*?)<\/h[12]>/gs)].map((match) =>
          match[1].replace(/<[^>]*>/g, ''),
        ),
      });
    } catch {
      return response
        .status(503)
        .json({ error: 'Rendering inspection could not reach the SSR origin.' });
    }
  });
  return router;
}
