import { createRoute, type OpenAPIHono, z } from '@hono/zod-openapi';
import {
  dateSchema,
  measurementsEntrySchema,
  waterEntrySchema,
  weightEntrySchema,
  workoutEntrySchema,
} from '@macro-br/contracts';
import { measurementEntries, waterEntries, weightEntries, workoutEntries } from '@macro-br/db';
import { and, asc, between, eq } from 'drizzle-orm';
import { requireSession } from '../require-session.js';
import type { AppEnv } from '../types.js';

/** Os tipos de registro e a tabela de cada um. */
const tables = {
  peso: weightEntries,
  medidas: measurementEntries,
  agua: waterEntries,
  treinos: workoutEntries,
} as const;
type Kind = keyof typeof tables;

/** Maior intervalo aceito na consulta do histórico de peso (um ano). */
export const MAX_RANGE_DAYS = 366;

const created = z.object({ id: z.string() });

function createEntryRoute<S extends z.ZodType>(kind: Kind, schema: S, summary: string) {
  return createRoute({
    method: 'post',
    path: `/v1/registros/${kind}`,
    summary,
    middleware: [requireSession] as const,
    request: { body: { content: { 'application/json': { schema } }, required: true } },
    responses: {
      201: { description: 'Registro salvo', content: { 'application/json': { schema: created } } },
      400: { description: 'Dados inválidos' },
      401: { description: 'Sem login' },
    },
  });
}

const dayRoute = createRoute({
  method: 'get',
  path: '/v1/registros',
  summary: 'Todos os registros de um dia (peso, medidas, água e treinos)',
  middleware: [requireSession] as const,
  request: { query: z.object({ data: dateSchema }) },
  responses: {
    200: { description: 'Registros do dia' },
    400: { description: 'Data inválida' },
    401: { description: 'Sem login' },
  },
});

const weightHistoryRoute = createRoute({
  method: 'get',
  path: '/v1/registros/peso',
  summary: 'Histórico de peso num intervalo de datas (para o gráfico das Semanas)',
  middleware: [requireSession] as const,
  request: { query: z.object({ de: dateSchema, ate: dateSchema }) },
  responses: {
    200: { description: 'Pesagens do intervalo, da mais antiga para a mais recente' },
    400: { description: 'Intervalo inválido' },
    401: { description: 'Sem login' },
  },
});

const deleteRoute = createRoute({
  method: 'delete',
  path: '/v1/registros/{tipo}/{id}',
  summary: 'Apaga um registro do usuário',
  middleware: [requireSession] as const,
  request: {
    params: z.object({
      tipo: z.enum(['peso', 'medidas', 'agua', 'treinos']),
      id: z.uuid('Id inválido'),
    }),
  },
  responses: {
    204: { description: 'Registro apagado' },
    400: { description: 'Tipo ou id inválido' },
    401: { description: 'Sem login' },
    404: { description: 'Registro não encontrado' },
  },
});

/** Número de dias entre duas datas AAAA-MM-DD (fim - início). */
export function daysBetween(start: string, end: string): number {
  const ms = Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}

export function registerTrackingRoutes(app: OpenAPIHono<AppEnv>) {
  app.openapi(createEntryRoute('peso', weightEntrySchema, 'Registra uma pesagem'), async (c) => {
    const input = c.req.valid('json');
    const [row] = await c
      .get('db')
      .insert(weightEntries)
      .values({ userId: c.get('user').id, ...input })
      .returning({ id: weightEntries.id });
    return c.json({ id: row?.id ?? '' }, 201);
  });

  app.openapi(
    createEntryRoute('medidas', measurementsEntrySchema, 'Registra medidas corporais'),
    async (c) => {
      const input = c.req.valid('json');
      const [row] = await c
        .get('db')
        .insert(measurementEntries)
        .values({ userId: c.get('user').id, ...input })
        .returning({ id: measurementEntries.id });
      return c.json({ id: row?.id ?? '' }, 201);
    },
  );

  app.openapi(createEntryRoute('agua', waterEntrySchema, 'Registra água bebida'), async (c) => {
    const input = c.req.valid('json');
    const [row] = await c
      .get('db')
      .insert(waterEntries)
      .values({ userId: c.get('user').id, ...input })
      .returning({ id: waterEntries.id });
    return c.json({ id: row?.id ?? '' }, 201);
  });

  app.openapi(
    createEntryRoute('treinos', workoutEntrySchema, 'Registra um treino feito no dia'),
    async (c) => {
      const input = c.req.valid('json');
      const [row] = await c
        .get('db')
        .insert(workoutEntries)
        .values({ userId: c.get('user').id, ...input })
        .returning({ id: workoutEntries.id });
      return c.json({ id: row?.id ?? '' }, 201);
    },
  );

  app.openapi(dayRoute, async (c) => {
    const db = c.get('db');
    const userId = c.get('user').id;
    const { data } = c.req.valid('query');

    const [weights, measurements, water, workouts] = await Promise.all([
      db
        .select()
        .from(weightEntries)
        .where(and(eq(weightEntries.userId, userId), eq(weightEntries.date, data)))
        .orderBy(asc(weightEntries.createdAt)),
      db
        .select()
        .from(measurementEntries)
        .where(and(eq(measurementEntries.userId, userId), eq(measurementEntries.date, data)))
        .orderBy(asc(measurementEntries.createdAt)),
      db
        .select()
        .from(waterEntries)
        .where(and(eq(waterEntries.userId, userId), eq(waterEntries.date, data)))
        .orderBy(asc(waterEntries.createdAt)),
      db
        .select()
        .from(workoutEntries)
        .where(and(eq(workoutEntries.userId, userId), eq(workoutEntries.date, data)))
        .orderBy(asc(workoutEntries.createdAt)),
    ]);

    return c.json(
      {
        date: data,
        weights: weights.map((w) => ({ id: w.id, weightKg: w.weightKg, fasting: w.fasting })),
        measurements: measurements.map((m) => ({
          id: m.id,
          waistCm: m.waistCm,
          hipCm: m.hipCm,
          armCm: m.armCm,
          thighCm: m.thighCm,
        })),
        water: {
          totalMilliliters: water.reduce((total, w) => total + w.milliliters, 0),
          entries: water.map((w) => ({ id: w.id, milliliters: w.milliliters })),
        },
        workouts: {
          totalMinutes: workouts.reduce((total, w) => total + w.minutes, 0),
          entries: workouts.map((w) => ({ id: w.id, type: w.type, minutes: w.minutes })),
        },
      },
      200,
    );
  });

  app.openapi(weightHistoryRoute, async (c) => {
    const { de, ate } = c.req.valid('query');
    const days = daysBetween(de, ate);
    if (days < 0) {
      return c.json(
        { error: 'intervalo_invalido', message: 'A data inicial é depois da final' },
        400,
      );
    }
    if (days > MAX_RANGE_DAYS) {
      return c.json(
        { error: 'intervalo_invalido', message: `O intervalo máximo é de ${MAX_RANGE_DAYS} dias` },
        400,
      );
    }

    const rows = await c
      .get('db')
      .select()
      .from(weightEntries)
      .where(and(eq(weightEntries.userId, c.get('user').id), between(weightEntries.date, de, ate)))
      .orderBy(asc(weightEntries.date), asc(weightEntries.createdAt));

    return c.json(
      rows.map((w) => ({ id: w.id, date: w.date, weightKg: w.weightKg, fasting: w.fasting })),
      200,
    );
  });

  app.openapi(deleteRoute, async (c) => {
    const { tipo, id } = c.req.valid('param');
    const table = tables[tipo];
    /* Só apaga se o registro for do usuário logado. */
    const deleted = await c
      .get('db')
      .delete(table)
      .where(and(eq(table.id, id), eq(table.userId, c.get('user').id)))
      .returning({ id: table.id });

    if (deleted.length === 0) return c.json({ error: 'nao_encontrado' }, 404);
    return c.body(null, 204);
  });
}
