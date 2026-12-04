import express from 'express';
import { PROPERTIES } from '@resortos/domain';
import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import { contentSecurityPolicy } from './content-security-policy';
const serverDist = dirname(fileURLToPath(import.meta.url));
const app = express();
app.disable('x-powered-by');
const configuredHosts = (process.env['NG_ALLOWED_HOSTS'] || '').split(',').filter(Boolean);
const publicHost = process.env['PUBLIC_ORIGIN']
  ? new URL(process.env['PUBLIC_ORIGIN']).hostname
  : undefined;
const allowedHosts = [
  ...configuredHosts,
  'localhost',
  '127.0.0.1',
  publicHost,
  process.env['VERCEL_URL'],
  process.env['VERCEL_PROJECT_PRODUCTION_URL'],
].filter((host): host is string => Boolean(host));
const angular = new AngularNodeAppEngine({
  allowedHosts,
  trustProxyHeaders: process.env['VERCEL']
    ? ['x-forwarded-host', 'x-forwarded-proto', 'x-forwarded-port', 'x-forwarded-for']
    : false,
});
app.use('/docs', express.static(resolve(process.cwd(), 'docs'), { index: false, maxAge: 0 }));
app.get('/sitemap.xml', (req, res) => {
  const origin =
    process.env['PUBLIC_ORIGIN'] ||
    (process.env['VERCEL_PROJECT_PRODUCTION_URL']
      ? 'https://' + process.env['VERCEL_PROJECT_PRODUCTION_URL']
      : 'http://localhost:4000');
  const paths = ['/', '/collections', ...PROPERTIES.map((p) => '/property/' + p.id)];
  res
    .type('application/xml')
    .send(
      '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
        paths.map((path) => '<url><loc>' + origin + path + '</loc></url>').join('') +
        '</urlset>',
    );
});
app.get('/robots.txt', (_req, res) => {
  const origin =
    process.env['PUBLIC_ORIGIN'] ||
    (process.env['VERCEL_PROJECT_PRODUCTION_URL']
      ? 'https://' + process.env['VERCEL_PROJECT_PRODUCTION_URL']
      : 'http://localhost:4000');
  res
    .type('text/plain')
    .send(
      'User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /owner\nDisallow: /api/\nSitemap: ' +
        origin +
        '/sitemap.xml',
    );
});
app.use('/api', async (req, res) => {
  try {
    const response = await fetch('http://127.0.0.1:3001/api' + req.url, {
      method: req.method,
      headers: {
        'Content-Type': 'application/json',
        cookie: req.headers.cookie || '',
        origin: req.headers.origin || '',
      },
      body: ['GET', 'HEAD'].includes(req.method)
        ? undefined
        : await new Promise<string>((resolve) => {
            let data = '';
            req.on('data', (chunk) => (data += chunk));
            req.on('end', () => resolve(data));
          }),
    });
    response.headers.forEach((v, k) => res.setHeader(k, v));
    res.status(response.status).send(Buffer.from(await response.arrayBuffer()));
  } catch {
    res.status(503).json({ error: 'Booking service unavailable. Please try again.' });
  }
});
app.use(
  express.static(resolve(serverDist, '../browser'), {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);
app.use((req, res, next) => {
  const cspNonce = randomBytes(18).toString('base64');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Vary', 'User-Agent, Cookie');
  res.setHeader(
    'X-Render-Audience',
    /bot|crawler|spider|GPTBot|Perplexity/i.test(req.headers['user-agent'] || '')
      ? 'crawler'
      : 'human',
  );
  angular
    .handle(req, { cspNonce })
    .then((response) => {
      if (!response) return next();
      response.headers.set('Content-Security-Policy', contentSecurityPolicy(cspNonce));
      return writeResponseToNodeResponse(response, res);
    })
    .catch(next);
});
if (isMainModule(import.meta.url))
  app.listen(Number(process.env['PORT'] || 4000), () =>
    console.log('ResortOS SSR http://localhost:4000'),
  );
export const reqHandler = createNodeRequestHandler(app);
