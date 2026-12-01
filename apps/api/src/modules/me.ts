import { createRoute, type OpenAPIHono, z } from '@hono/zod-openapi';
import { users } from '@macro-br/db';
import { eq } from 'drizzle-orm';
import { requireSession } from '../require-session.js';
import type { AppEnv } from '../types.js';

const meRoute = createRoute({
  method: 'get',
  path: '/v1/eu',
  summary: 'Dados do usuário logado',
  middleware: [requireSession] as const,
  responses: {
    200: {
      description: 'Usuário logado',
      content: {
        'application/json': {
          schema: z.object({
            id: z.string(),
            email: z.string(),
            name: z.string(),
            theme: z.enum(['system', 'light', 'dark']),
          }),
        },
      },
    },
    401: { description: 'Sem login' },
  },
});

export function registerMeRoutes(app: OpenAPIHono<AppEnv>) {
  app.openapi(meRoute, async (c) => {
    const { id } = c.get('user');
    const [user] = await c
      .get('db')
      .select({ id: users.id, email: users.email, name: users.name, theme: users.theme })
      .from(users)
      .where(eq(users.id, id));
    if (!user) return c.json({ error: 'nao_autenticado' }, 401);
    return c.json(user, 200);
  });
}
