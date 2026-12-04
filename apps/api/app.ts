import { HttpError } from './http/http-error.ts';
import express, { type ErrorRequestHandler } from 'express';
import { canStartPrivilegedSession } from './infrastructure/access-policy.ts';
import { z, ZodError } from 'zod';
import { getRedis } from './infrastructure/redis.ts';
import { createSession, deleteSession, sessionId } from './infrastructure/session.repository.ts';
import { bookingRoutes } from './http/booking.routes.ts';
import { aiRoutes } from './http/ai.routes.ts';
import { diagnosticsRoutes } from './http/diagnostics.routes.ts';
import { PROPERTIES } from '#domain';
export function createApi() {
  const app = express();
  const redis = getRedis();
  app.disable('x-powered-by');
  if (process.env['VERCEL']) app.set('trust proxy', 1);
  app.use(express.json({ limit: '16kb' }));
  app.use('/api', (request, response, next) => {
    response.set('Cache-Control', 'private, no-store');
    response.set('X-Content-Type-Options', 'nosniff');
    const origin = request.get('origin');
    const allowed = [
      process.env['PUBLIC_ORIGIN'],
      process.env['VERCEL_PROJECT_PRODUCTION_URL']
        ? 'https://' + process.env['VERCEL_PROJECT_PRODUCTION_URL']
        : null,
      process.env['VERCEL_URL'] ? 'https://' + process.env['VERCEL_URL'] : null,
    ];
    if (
      origin &&
      (Boolean(process.env['VERCEL']) ||
        !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) &&
      !allowed.includes(origin)
    )
      return response.status(403).json({ error: 'Origin rejected.' });
    return next();
  });
  app.get('/api/properties', (_request, response) => response.json(PROPERTIES));
  app.post('/api/session', async (request, response) => {
    const { role, accessCode } = z
      .object({
        role: z.enum(['guest', 'owner', 'admin']),
        accessCode: z.string().max(128).optional(),
      })
      .strict()
      .parse(request.body);
    if (process.env['VERCEL'] && redis) {
      const count = await redis.eval(
        "local n=redis.call('INCR',KEYS[1]);if n==1 then redis.call('EXPIRE',KEYS[1],900) end;return n",
        ['resortos:session-rate:' + request.ip + ':' + Math.floor(Date.now() / 900000)],
        [],
      );
      if (Number(count) > 20)
        return response.status(429).json({ error: 'Please wait before trying to sign in again.' });
    }
    if (
      !canStartPrivilegedSession(
        role,
        accessCode,
        Boolean(process.env['VERCEL']),
        process.env['PRIVILEGED_ACCESS_CODE'],
      )
    )
      return response
        .status(403)
        .json({ error: 'Owner/admin access requires a valid private access code.' });
    const id = await createSession(redis, role);
    response.cookie('resortos_session', id, {
      httpOnly: true,
      sameSite: 'strict',
      secure: Boolean(process.env['VERCEL']),
      maxAge: 3600000,
    });
    return response.json({ role, demo: true });
  });
  app.delete('/api/session', async (request, response) => {
    await deleteSession(redis, sessionId(request));
    response.clearCookie('resortos_session');
    response.json({ ok: true });
  });
  app.use('/api', bookingRoutes(redis));
  app.use('/api/ai', aiRoutes(redis));
  app.use('/api', diagnosticsRoutes(redis));
  const errorHandler: ErrorRequestHandler = (
    error: Error & { status?: number },
    _request,
    response,
    _next,
  ) => {
    if (error instanceof ZodError)
      return response.status(400).json({ error: error.issues[0]?.message || 'Invalid request.' });
    if (error instanceof SyntaxError)
      return response.status(400).json({ error: 'Invalid JSON request.' });
    if (error instanceof HttpError && error.status < 500)
      return response.status(error.status).json({ error: error.message });
    return response
      .status(503)
      .json({ error: 'The service is temporarily unavailable. Please try again.' });
  };
  app.use(errorHandler);
  return app;
}
