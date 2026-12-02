import { createRoute, type OpenAPIHono, z } from '@hono/zod-openapi';
import { foods, searchFoods, TACO_CITATION } from '@macro-br/db';
import { and, eq, isNull, or } from 'drizzle-orm';
import { requireSession } from '../require-session.js';
import type { AppEnv } from '../types.js';

/** De onde vem cada alimento, para mostrar a fonte no app. */
function citationFor(source: string): string | null {
  return source === 'taco' ? TACO_CITATION : null;
}

const searchRoute = createRoute({
  method: 'get',
  path: '/v1/alimentos',
  summary: 'Busca alimentos pelo nome (sem precisar de acento ou maiúscula)',
  middleware: [requireSession] as const,
  request: {
    query: z.object({
      busca: z.string().trim().min(2, 'Digite pelo menos 2 letras').max(100, 'Busca muito longa'),
      limite: z.coerce.number().int().min(1).max(50).default(20),
    }),
  },
  responses: {
    200: { description: 'Alimentos encontrados, em ordem alfabética (valores por 100 g)' },
    400: { description: 'Busca inválida' },
    401: { description: 'Sem login' },
  },
});

const getRoute = createRoute({
  method: 'get',
  path: '/v1/alimentos/{id}',
  summary: 'Um alimento, com a fonte dos valores',
  middleware: [requireSession] as const,
  request: { params: z.object({ id: z.string().min(1).max(100) }) },
  responses: {
    200: { description: 'O alimento (valores por 100 g)' },
    401: { description: 'Sem login' },
    404: { description: 'Alimento não encontrado' },
  },
});

export function registerFoodRoutes(app: OpenAPIHono<AppEnv>) {
  app.openapi(searchRoute, async (c) => {
    const { busca, limite } = c.req.valid('query');
    const result = await searchFoods(c.get('db'), busca, {
      userId: c.get('user').id,
      limit: limite,
    });
    return c.json(
      result.map((f) => ({ ...f, citation: citationFor(f.source) })),
      200,
    );
  });

  app.openapi(getRoute, async (c) => {
    const { id } = c.req.valid('param');
    /* Alimentos públicos (TACO) ou criados pelo próprio usuário. */
    const [food] = await c
      .get('db')
      .select({
        id: foods.id,
        source: foods.source,
        name: foods.name,
        category: foods.category,
        kcalPer100g: foods.kcalPer100g,
        proteinPer100g: foods.proteinPer100g,
      })
      .from(foods)
      .where(
        and(
          eq(foods.id, id),
          or(isNull(foods.ownerUserId), eq(foods.ownerUserId, c.get('user').id)),
        ),
      );

    if (!food) return c.json({ error: 'nao_encontrado' }, 404);
    return c.json({ ...food, citation: citationFor(food.source) }, 200);
  });
}
