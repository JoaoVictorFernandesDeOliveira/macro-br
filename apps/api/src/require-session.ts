import { createMiddleware } from 'hono/factory';
import type { AppEnv } from './types.js';

/** Exige login: sem sessão válida, responde 401. Com sessão, coloca o usuário em c.get('user'). */
export const requireSession = createMiddleware<AppEnv>(async (c, next) => {
  const session = await c.get('auth').api.getSession({ headers: c.req.raw.headers });
  if (!session) {
    return c.json({ error: 'nao_autenticado' }, 401);
  }
  c.set('user', { id: session.user.id, email: session.user.email, name: session.user.name });
  await next();
  return undefined;
});
