import { createRoute, type OpenAPIHono } from '@hono/zod-openapi';
import { deleteUserAccount, exportUserData } from '@macro-br/db';
import { requireSession } from '../require-session.js';
import { todayInBrazil } from '../today.js';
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

const exportRoute = createRoute({
  method: 'get',
  path: '/v1/conta/exportar',
  summary: 'Baixa uma cópia de todos os dados do usuário em JSON (LGPD, art. 18 e 19)',
  middleware: [requireSession] as const,
  responses: {
    200: { description: 'Arquivo JSON com os dados (download)' },
    401: { description: 'Sem login' },
  },
});

export function registerAccountRoutes(app: OpenAPIHono<AppEnv>) {
  app.openapi(exportRoute, async (c) => {
    const data = await exportUserData(c.get('db'), c.get('user').id);
    /* Download com nome de arquivo, e sem guardar em cache: são dados de saúde. */
    c.header('content-disposition', `attachment; filename="macrobr-dados-${todayInBrazil()}.json"`);
    c.header('cache-control', 'no-store');
    return c.json(data, 200);
  });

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
