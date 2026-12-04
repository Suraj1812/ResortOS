import type { Redis } from '@upstash/redis';
import { Router } from 'express';
import { createHash } from 'node:crypto';
import { answerQuestion } from '../ai/assistant.service.ts';
import { readBudget } from '../ai/budget.ts';
import { getSession, sessionId } from '../infrastructure/session.repository.ts';
export function aiRoutes(redis: Redis | null) {
  const router = Router();
  router.get('/status', async (_request, response) => {
    const configured = Boolean(redis && process.env['ANTHROPIC_API_KEY']);
    response.json({
      available: configured,
      persistence: redis ? 'upstash' : 'unavailable',
      budget: configured && redis ? await readBudget(redis) : null,
      note: configured
        ? 'Live responses consume the shared application budget.'
        : 'Server credentials required before it can answer.',
    });
  });
  router.post('/answer', async (request, response) => {
    const session = await getSession(redis, sessionId(request));
    const identity = createHash('sha256')
      .update(request.ip || 'local')
      .digest('hex')
      .slice(0, 20);
    const result = await answerQuestion(redis, request.body, session?.role || 'guest', identity);
    response.json(result);
  });
  return router;
}
