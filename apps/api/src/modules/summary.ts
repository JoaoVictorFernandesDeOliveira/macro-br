import { createRoute, type OpenAPIHono, z } from '@hono/zod-openapi';
import { dateSchema } from '@macro-br/contracts';
import { foodCompositionUncertaintyV1, kgFromEnergyBalance, type Range } from '@macro-br/core';
import {
  assessments,
  foods,
  mealItems,
  meals,
  professionalTargets,
  targets,
  waterEntries,
  weightEntries,
  workoutEntries,
  type Database,
} from '@macro-br/db';
import { and, asc, between, desc, eq, lte } from 'drizzle-orm';
import { requireSession } from '../require-session.js';
import type { AppEnv } from '../types.js';
import { nutrientsFor, round, roundRange, totalsFor } from './meals.js';

/** A − B e A + B entre faixas, no pior caso (o mínimo do saldo usa o máximo do que foi comido). */
function subtractRanges(a: Range, b: Range): Range {
  return { min: a.min - b.max, avg: a.avg - b.avg, max: a.max - b.min };
}
function addRanges(a: Range, b: Range): Range {
  return { min: a.min + b.min, avg: a.avg + b.avg, max: a.max + b.max };
}

/** Datas AAAA-MM-DD de `start` até `start + days - 1`. */
export function dateRange(start: string, days: number): string[] {
  const first = new Date(`${start}T00:00:00Z`);
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(first);
    d.setUTCDate(first.getUTCDate() + i);
    return d.toISOString().slice(0, 10);
  });
}

export function isMonday(date: string): boolean {
  return new Date(`${date}T00:00:00Z`).getUTCDay() === 1;
}

/**
 * Metas calculadas válidas em cada data: para cada métrica, a mais recente com
 * valid_from até aquela data. É o que garante a "meta da época" nas semanas antigas.
 */
async function targetsByDate(db: Database, userId: string, dates: readonly string[]) {
  const last = dates[dates.length - 1] ?? '';
  const rows = await db
    .select()
    .from(targets)
    .where(and(eq(targets.userId, userId), lte(targets.validFrom, last)))
    .orderBy(desc(targets.validFrom), desc(targets.createdAt));

  return new Map(
    dates.map((date) => {
      const pick = (metric: (typeof rows)[number]['metric']) => {
        const row = rows.find((r) => r.metric === metric && r.validFrom <= date);
        return row ? { min: row.min, avg: row.avg, max: row.max } : null;
      };
      return [
        date,
        { energy: pick('energy_kcal'), intake: pick('intake_kcal'), protein: pick('protein_g') },
      ] as const;
    }),
  );
}

/** Calorias e proteína comidas e planejadas em cada data (antes da margem de erro). */
async function mealsByDate(db: Database, userId: string, from: string, to: string) {
  const rows = await db
    .select({
      date: meals.date,
      status: meals.status,
      quantityGrams: mealItems.quantityGrams,
      kcalPer100g: foods.kcalPer100g,
      proteinPer100g: foods.proteinPer100g,
    })
    .from(meals)
    .innerJoin(mealItems, eq(mealItems.mealId, meals.id))
    .innerJoin(foods, eq(foods.id, mealItems.foodId))
    .where(and(eq(meals.userId, userId), between(meals.date, from, to)));

  return rows.map((r) => ({ date: r.date, status: r.status, ...nutrientsFor(r.quantityGrams, r) }));
}

interface DayTarget {
  energy: Range | null;
  intake: Range | null;
  protein: Range | null;
}
const NO_TARGET: DayTarget = { energy: null, intake: null, protein: null };

/** O que foi comido num dia, o saldo (gasto − comido) e a proteína em relação ao mínimo. */
function daySummary(
  items: readonly { status: string; kcal: number; proteinGrams: number }[],
  target: DayTarget,
) {
  const eatenItems = items.filter((i) => i.status === 'eaten');
  const eaten = totalsFor(eatenItems);
  const planned = totalsFor(items.filter((i) => i.status === 'planned'));
  const logged = eatenItems.length > 0;

  /* Saldo positivo = déficit (gastou mais do que comeu). Sem gasto calculado, não há saldo. */
  const balance = target.energy ? subtractRanges(target.energy, eaten.kcal) : null;
  const minimum = target.protein?.avg ?? null;
  /* Saldo que a meta pede: gasto médio − meta de calorias (ex.: 440–880 kcal para perder gordura). */
  const targetBalance =
    target.energy && target.intake
      ? {
          min: target.energy.avg - target.intake.max,
          avg: target.energy.avg - target.intake.avg,
          max: target.energy.avg - target.intake.min,
        }
      : null;

  return {
    logged,
    eaten,
    planned,
    energyExpenditure: target.energy ? roundRange(target.energy, 0) : null,
    balance: balance ? roundRange(balance, 0) : null,
    calorieTarget: target.intake ? roundRange(target.intake, 0) : null,
    /* Quanto ainda dá para comer até a meta média (negativo = passou da meta). */
    remainingKcal: target.intake ? round(target.intake.avg - eaten.kcal.avg, 0) : null,
    targetBalance: targetBalance ? roundRange(targetBalance, 0) : null,
    protein: {
      minimumGrams: minimum === null ? null : round(minimum, 1),
      remainingGrams:
        minimum === null ? null : round(Math.max(0, minimum - eaten.proteinGrams.avg), 1),
      hit: minimum === null ? null : eaten.proteinGrams.avg >= minimum,
    },
  };
}

const RULES_USED = (() => {
  const { rule } = foodCompositionUncertaintyV1({ kcal: 0, proteinGrams: 0 });
  return [rule, { id: 'tdee-factorial', version: 1 }, { id: 'calorie-target-by-goal', version: 1 }];
})();

const dayRoute = createRoute({
  method: 'get',
  path: '/v1/resumo/dia',
  summary: 'Painel do dia (Hoje): comido × planejado, saldo do dia, proteína, água, treinos e peso',
  middleware: [requireSession] as const,
  request: { query: z.object({ data: dateSchema }) },
  responses: {
    200: { description: 'Resumo do dia, com faixas mín–média–máx' },
    400: { description: 'Data inválida' },
    401: { description: 'Sem login' },
  },
});

const weekRoute = createRoute({
  method: 'get',
  path: '/v1/resumo/semana',
  summary: 'Resumo da semana (segunda a domingo): saldo, proteína e variação do peso',
  middleware: [requireSession] as const,
  request: { query: z.object({ inicio: dateSchema }) },
  responses: {
    200: { description: 'Resumo da semana e de cada dia' },
    400: { description: 'A semana precisa começar numa segunda-feira' },
    401: { description: 'Sem login' },
  },
});

/** Modo acompanhamento e metas do profissional, pela avaliação mais recente. */
async function monitoring(db: Database, userId: string) {
  const [assessment] = await db
    .select({ healthConditions: assessments.healthConditions })
    .from(assessments)
    .where(eq(assessments.userId, userId))
    .orderBy(desc(assessments.createdAt))
    .limit(1);
  const monitoringMode = (assessment?.healthConditions.length ?? 0) > 0;
  if (!monitoringMode) return { monitoringMode, professionalTargets: null };

  const [pro] = await db
    .select()
    .from(professionalTargets)
    .where(eq(professionalTargets.userId, userId))
    .limit(1);
  return {
    monitoringMode,
    professionalTargets: pro
      ? {
          setBy: pro.setBy,
          kcalPerDay: pro.kcalPerDay,
          proteinGramsPerDay: pro.proteinGramsPerDay,
          waterLitersPerDay: pro.waterLitersPerDay,
          showCalories: pro.showCalories,
        }
      : null,
  };
}

export function registerSummaryRoutes(app: OpenAPIHono<AppEnv>) {
  app.openapi(dayRoute, async (c) => {
    const { data } = c.req.valid('query');
    const db = c.get('db');
    const userId = c.get('user').id;

    const [targetMap, items, water, workouts, weights, mode] = await Promise.all([
      targetsByDate(db, userId, [data]),
      mealsByDate(db, userId, data, data),
      db
        .select({ ml: waterEntries.milliliters })
        .from(waterEntries)
        .where(and(eq(waterEntries.userId, userId), eq(waterEntries.date, data))),
      db
        .select({ minutes: workoutEntries.minutes })
        .from(workoutEntries)
        .where(and(eq(workoutEntries.userId, userId), eq(workoutEntries.date, data))),
      db
        .select({ weightKg: weightEntries.weightKg })
        .from(weightEntries)
        .where(and(eq(weightEntries.userId, userId), eq(weightEntries.date, data)))
        .orderBy(desc(weightEntries.createdAt))
        .limit(1),
      monitoring(db, userId),
    ]);

    const target = targetMap.get(data) ?? NO_TARGET;
    return c.json(
      {
        date: data,
        ...mode,
        ...daySummary(items, target),
        water: { totalMilliliters: water.reduce((t, w) => t + w.ml, 0) },
        workouts: { totalMinutes: workouts.reduce((t, w) => t + w.minutes, 0) },
        weightKg: weights[0]?.weightKg ?? null,
        rules: RULES_USED,
      },
      200,
    );
  });

  app.openapi(weekRoute, async (c) => {
    const { inicio } = c.req.valid('query');
    if (!isMonday(inicio)) {
      return c.json({ error: 'semana_invalida', message: 'A semana começa na segunda-feira' }, 400);
    }
    const db = c.get('db');
    const userId = c.get('user').id;
    const dates = dateRange(inicio, 7);
    const fim = dates[6] ?? inicio;

    const [targetMap, items, weights] = await Promise.all([
      targetsByDate(db, userId, dates),
      mealsByDate(db, userId, inicio, fim),
      db
        .select({ date: weightEntries.date, weightKg: weightEntries.weightKg })
        .from(weightEntries)
        .where(and(eq(weightEntries.userId, userId), between(weightEntries.date, inicio, fim)))
        .orderBy(asc(weightEntries.date), asc(weightEntries.createdAt)),
    ]);

    const days = dates.map((date) => ({
      date,
      ...daySummary(
        items.filter((i) => i.date === date),
        targetMap.get(date) ?? NO_TARGET,
      ),
    }));

    /* Só os dias com refeição registrada entram nas médias e no saldo da semana:
       um dia sem registro não é um dia de jejum. */
    const logged = days.filter((d) => d.logged);
    const withBalance = logged.filter((d) => d.balance !== null);
    const balance =
      withBalance.length === 0
        ? null
        : withBalance.map((d) => d.balance as Range).reduce(addRanges);
    const withTarget = logged.filter((d) => d.targetBalance !== null);
    const targetBalance =
      withTarget.length === 0
        ? null
        : withTarget.map((d) => d.targetBalance as Range).reduce(addRanges);
    const proteinAvg =
      logged.length === 0
        ? null
        : logged.reduce((t, d) => t + d.eaten.proteinGrams.avg, 0) / logged.length;

    const first = weights[0] ?? null;
    const last = weights[weights.length - 1] ?? null;

    return c.json(
      {
        start: inicio,
        end: fim,
        days,
        totals: {
          loggedDays: logged.length,
          balance,
          targetBalance,
          /* Estimativa pela regra clássica de ~7.700 kcal/kg (positivo = perda). */
          estimatedLossKg: balance
            ? {
                min: round(kgFromEnergyBalance(balance.min), 2),
                avg: round(kgFromEnergyBalance(balance.avg), 2),
                max: round(kgFromEnergyBalance(balance.max), 2),
              }
            : null,
          proteinAvgGrams: proteinAvg === null ? null : round(proteinAvg, 1),
          proteinAvgGramsPerKg:
            proteinAvg === null || !last ? null : round(proteinAvg / last.weightKg, 2),
          daysProteinHit: days.filter((d) => d.protein.hit === true).length,
        },
        weight: {
          first,
          last,
          changeKg: first && last ? round(last.weightKg - first.weightKg, 2) : null,
        },
        rules: RULES_USED,
      },
      200,
    );
  });
}
