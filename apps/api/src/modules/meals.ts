import { createRoute, type OpenAPIHono, z } from '@hono/zod-openapi';
import { dateSchema, mealSchema } from '@macro-br/contracts';
import { foodCompositionUncertaintyV1, formatReference, type Range } from '@macro-br/core';
import { foods, mealItems, meals } from '@macro-br/db';
import { and, asc, eq, inArray, isNull, or } from 'drizzle-orm';
import { requireSession } from '../require-session.js';
import type { AppEnv } from '../types.js';

const created = z.object({ id: z.string() });

const createMealRoute = createRoute({
  method: 'post',
  path: '/v1/refeicoes',
  summary: 'Registra uma refeição (comida ou planejada) com os alimentos e as quantidades',
  middleware: [requireSession] as const,
  request: { body: { content: { 'application/json': { schema: mealSchema } }, required: true } },
  responses: {
    201: { description: 'Refeição salva', content: { 'application/json': { schema: created } } },
    400: { description: 'Dados inválidos ou alimento não encontrado' },
    401: { description: 'Sem login' },
  },
});

const dayRoute = createRoute({
  method: 'get',
  path: '/v1/refeicoes',
  summary: 'Refeições de um dia, com calorias e proteína em faixa mín–média–máx',
  middleware: [requireSession] as const,
  request: { query: z.object({ data: dateSchema }) },
  responses: {
    200: { description: 'Refeições do dia e totais (comido e planejado)' },
    400: { description: 'Data inválida' },
    401: { description: 'Sem login' },
  },
});

const idParams = z.object({ id: z.uuid('Id inválido') });

const updateStatusRoute = createRoute({
  method: 'patch',
  path: '/v1/refeicoes/{id}',
  summary: 'Marca uma refeição planejada como comida (ou o contrário)',
  middleware: [requireSession] as const,
  request: {
    params: idParams,
    body: {
      content: {
        'application/json': { schema: z.strictObject({ status: z.enum(['eaten', 'planned']) }) },
      },
      required: true,
    },
  },
  responses: {
    204: { description: 'Refeição atualizada' },
    400: { description: 'Dados inválidos' },
    401: { description: 'Sem login' },
    404: { description: 'Refeição não encontrada' },
  },
});

const deleteRoute = createRoute({
  method: 'delete',
  path: '/v1/refeicoes/{id}',
  summary: 'Apaga uma refeição do usuário',
  middleware: [requireSession] as const,
  request: { params: idParams },
  responses: {
    204: { description: 'Refeição apagada' },
    400: { description: 'Id inválido' },
    401: { description: 'Sem login' },
    404: { description: 'Refeição não encontrada' },
  },
});

/** Calorias e proteína de uma quantidade, a partir dos valores por 100 g. */
export function nutrientsFor(
  quantityGrams: number,
  per100g: { kcalPer100g: number; proteinPer100g: number },
) {
  return {
    kcal: (per100g.kcalPer100g * quantityGrams) / 100,
    proteinGrams: (per100g.proteinPer100g * quantityGrams) / 100,
  };
}

export function round(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function roundRange(range: Range, decimals: number): Range {
  return {
    min: round(range.min, decimals),
    avg: round(range.avg, decimals),
    max: round(range.max, decimals),
  };
}

/**
 * Soma os itens e aplica a margem de erro da tabela (±10%).
 * O arredondamento é só no fim: kcal inteiro, proteína com 1 casa.
 */
export function totalsFor(items: readonly { kcal: number; proteinGrams: number }[]) {
  const sum = items.reduce(
    (acc, i) => ({ kcal: acc.kcal + i.kcal, proteinGrams: acc.proteinGrams + i.proteinGrams }),
    { kcal: 0, proteinGrams: 0 },
  );
  const { value } = foodCompositionUncertaintyV1(sum);
  return { kcal: roundRange(value.kcal, 0), proteinGrams: roundRange(value.proteinGrams, 1) };
}

export function registerMealRoutes(app: OpenAPIHono<AppEnv>) {
  app.openapi(createMealRoute, async (c) => {
    const meal = c.req.valid('json');
    const db = c.get('db');
    const userId = c.get('user').id;

    /* Todos os alimentos precisam existir e ser públicos ou do próprio usuário. */
    const foodIds = [...new Set(meal.items.map((i) => i.foodId))];
    const found = await db
      .select({ id: foods.id })
      .from(foods)
      .where(
        and(
          inArray(foods.id, foodIds),
          or(isNull(foods.ownerUserId), eq(foods.ownerUserId, userId)),
        ),
      );
    const foundIds = new Set(found.map((f) => f.id));
    const missing = foodIds.filter((id) => !foundIds.has(id));
    if (missing.length > 0) {
      return c.json({ error: 'alimento_nao_encontrado', foodIds: missing }, 400);
    }

    const id = await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(meals)
        .values({ userId, date: meal.date, type: meal.type, status: meal.status })
        .returning({ id: meals.id });
      if (!row) throw new Error('refeição não foi salva');
      await tx.insert(mealItems).values(
        meal.items.map((item, position) => ({
          mealId: row.id,
          foodId: item.foodId,
          quantityGrams: item.quantityGrams,
          preparation: item.preparation ?? null,
          position,
        })),
      );
      return row.id;
    });

    return c.json({ id }, 201);
  });

  app.openapi(dayRoute, async (c) => {
    const { data } = c.req.valid('query');
    const db = c.get('db');

    /* A ordem do enum no banco é a ordem do dia: café, almoço, lanche, jantar, lanche extra. */
    const dayMeals = await db
      .select()
      .from(meals)
      .where(and(eq(meals.userId, c.get('user').id), eq(meals.date, data)))
      .orderBy(asc(meals.type), asc(meals.createdAt));

    const rows =
      dayMeals.length === 0
        ? []
        : await db
            .select({
              id: mealItems.id,
              mealId: mealItems.mealId,
              foodId: mealItems.foodId,
              name: foods.name,
              quantityGrams: mealItems.quantityGrams,
              preparation: mealItems.preparation,
              kcalPer100g: foods.kcalPer100g,
              proteinPer100g: foods.proteinPer100g,
            })
            .from(mealItems)
            .innerJoin(foods, eq(foods.id, mealItems.foodId))
            .where(
              inArray(
                mealItems.mealId,
                dayMeals.map((m) => m.id),
              ),
            )
            .orderBy(asc(mealItems.position));

    const items = rows.map((r) => ({ ...r, ...nutrientsFor(r.quantityGrams, r) }));

    const result = dayMeals.map((m) => {
      const mealRows = items.filter((i) => i.mealId === m.id);
      return {
        id: m.id,
        type: m.type,
        status: m.status,
        items: mealRows.map((i) => ({
          id: i.id,
          foodId: i.foodId,
          name: i.name,
          quantityGrams: i.quantityGrams,
          preparation: i.preparation,
          kcal: round(i.kcal, 0),
          proteinGrams: round(i.proteinGrams, 1),
        })),
        totals: totalsFor(mealRows),
      };
    });

    const eatenIds = new Set(dayMeals.filter((m) => m.status === 'eaten').map((m) => m.id));
    const rule = foodCompositionUncertaintyV1({ kcal: 0, proteinGrams: 0 }).rule;

    return c.json(
      {
        date: data,
        meals: result,
        totals: {
          eaten: totalsFor(items.filter((i) => eatenIds.has(i.mealId))),
          planned: totalsFor(items.filter((i) => !eatenIds.has(i.mealId))),
        },
        rule: { ...rule, citation: formatReference('levine1987') },
      },
      200,
    );
  });

  app.openapi(updateStatusRoute, async (c) => {
    const { id } = c.req.valid('param');
    const { status } = c.req.valid('json');
    const updated = await c
      .get('db')
      .update(meals)
      .set({ status })
      .where(and(eq(meals.id, id), eq(meals.userId, c.get('user').id)))
      .returning({ id: meals.id });

    if (updated.length === 0) return c.json({ error: 'nao_encontrado' }, 404);
    return c.body(null, 204);
  });

  app.openapi(deleteRoute, async (c) => {
    const { id } = c.req.valid('param');
    /* Os itens saem junto (cascade). */
    const deleted = await c
      .get('db')
      .delete(meals)
      .where(and(eq(meals.id, id), eq(meals.userId, c.get('user').id)))
      .returning({ id: meals.id });

    if (deleted.length === 0) return c.json({ error: 'nao_encontrado' }, 404);
    return c.body(null, 204);
  });
}
