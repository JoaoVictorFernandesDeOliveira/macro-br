import { createRoute, type OpenAPIHono } from '@hono/zod-openapi';
import { deleteUserAccount } from '@macro-br/db';
import { requireSession } from '../require-session.js';
import type { AppEnv } from '../types.js';

const deleteAccountRoute = createRoute({
  method: 'delete',
  path: '/v1/conta',
  summary: 'Exclui a conta e todos os dados do usuário (LGPD)',
  middleware: [requireSession] as const,
  responses: {
    204: { description: 'Conta e dados apagados' },
    401: { description: 'Sem login' },
  },
});

export function registerAccountRoutes(app: OpenAPIHono<AppEnv>) {
  app.openapi(deleteAccountRoute, async (c) => {
    /* Primeiro encerra a sessão (para o navegador apagar o cookie), depois apaga tudo. */
    const signOut = await c
      .get('auth')
      .api.signOut({ headers: c.req.raw.headers, returnHeaders: true });
    await deleteUserAccount(c.get('db'), c.get('user').id);
    for (const cookie of signOut.headers.getSetCookie()) {
      c.header('set-cookie', cookie, { append: true });
    }
    return c.body(null, 204);
  });
}
