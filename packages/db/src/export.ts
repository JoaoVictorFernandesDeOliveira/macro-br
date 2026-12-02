import { asc, eq, inArray } from 'drizzle-orm';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import type * as schema from './schema/index.js';
import {
  assessments,
  assessmentTrainings,
  consents,
  foods,
  mealItems,
  meals,
  measurementEntries,
  professionalTargets,
  targets,
  users,
  waterEntries,
  weightEntries,
  workoutEntries,
} from './schema/index.js';

type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

/** Versão do formato do arquivo exportado. Mudou a estrutura = nova versão. */
export const EXPORT_FORMAT_VERSION = 1;

/**
 * Tabelas que entram na exportação, e onde aparecem no arquivo.
 * Um teste garante que toda tabela do schema está aqui ou em EXPORT_EXCLUDED_TABLES:
 * criar uma tabela nova sem decidir se ela é exportada quebra o teste.
 */
export const EXPORTED_TABLES = {
  users: 'account',
  consents: 'consents',
  assessments: 'assessments',
  assessment_trainings: 'assessments[].trainings',
  targets: 'targets',
  professional_targets: 'professionalTargets',
  foods: 'ownFoods',
  meals: 'meals',
  meal_items: 'meals[].items',
  weight_entries: 'weights',
  measurement_entries: 'measurements',
  water_entries: 'water',
  workout_entries: 'workouts',
} as const;

/** Tabelas que ficam de fora, e por quê. */
export const EXPORT_EXCLUDED_TABLES = {
  accounts: 'Guarda o hash da senha: nunca sai do banco.',
  sessions: 'Tokens de login: exportar permitiria entrar na conta.',
  verifications: 'Códigos temporários de verificação de e-mail e senha.',
} as const;

/**
 * Exportar dados (LGPD, art. 18, II e V, e art. 19, § 3º): cópia completa dos dados
 * pessoais do usuário, em JSON, para ele guardar ou levar para outro serviço.
 * Alimentos da TACO não entram (são públicos); os alimentos próprios entram.
 */
export async function exportUserData(db: Db, userId: string, now: Date = new Date()) {
  const [account] = await db
    .select({
      name: users.name,
      email: users.email,
      emailVerified: users.emailVerified,
      theme: users.theme,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
    })
    .from(users)
    .where(eq(users.id, userId));
  if (!account) throw new Error('Usuário não encontrado');

  const [
    consentRows,
    assessmentRows,
    targetRows,
    professionalRows,
    ownFoods,
    mealRows,
    weights,
    measurements,
    water,
    workouts,
  ] = await Promise.all([
    db.select().from(consents).where(eq(consents.userId, userId)).orderBy(asc(consents.acceptedAt)),
    db
      .select()
      .from(assessments)
      .where(eq(assessments.userId, userId))
      .orderBy(asc(assessments.createdAt)),
    db
      .select()
      .from(targets)
      .where(eq(targets.userId, userId))
      .orderBy(asc(targets.validFrom), asc(targets.createdAt)),
    db
      .select()
      .from(professionalTargets)
      .where(eq(professionalTargets.userId, userId))
      .orderBy(asc(professionalTargets.createdAt)),
    db.select().from(foods).where(eq(foods.ownerUserId, userId)).orderBy(asc(foods.name)),
    db
      .select()
      .from(meals)
      .where(eq(meals.userId, userId))
      .orderBy(asc(meals.date), asc(meals.type), asc(meals.createdAt)),
    db
      .select()
      .from(weightEntries)
      .where(eq(weightEntries.userId, userId))
      .orderBy(asc(weightEntries.date)),
    db
      .select()
      .from(measurementEntries)
      .where(eq(measurementEntries.userId, userId))
      .orderBy(asc(measurementEntries.date)),
    db
      .select()
      .from(waterEntries)
      .where(eq(waterEntries.userId, userId))
      .orderBy(asc(waterEntries.date)),
    db
      .select()
      .from(workoutEntries)
      .where(eq(workoutEntries.userId, userId))
      .orderBy(asc(workoutEntries.date)),
  ]);

  const assessmentIds = assessmentRows.map((a) => a.id);
  const mealIds = mealRows.map((m) => m.id);
  const [trainings, items] = await Promise.all([
    assessmentIds.length === 0
      ? []
      : db
          .select()
          .from(assessmentTrainings)
          .where(inArray(assessmentTrainings.assessmentId, assessmentIds)),
    mealIds.length === 0
      ? []
      : db
          .select({
            mealId: mealItems.mealId,
            foodId: mealItems.foodId,
            foodName: foods.name,
            quantityGrams: mealItems.quantityGrams,
            preparation: mealItems.preparation,
            position: mealItems.position,
          })
          .from(mealItems)
          .innerJoin(foods, eq(foods.id, mealItems.foodId))
          .where(inArray(mealItems.mealId, mealIds))
          .orderBy(asc(mealItems.position)),
  ]);

  /* O id do usuário aparece em quase toda linha; no arquivo ele é redundante. */
  const omitUser = <T extends { userId: string }>({ userId: _userId, ...rest }: T) => rest;

  return {
    format: 'macrobr-export',
    formatVersion: EXPORT_FORMAT_VERSION,
    exportedAt: now.toISOString(),
    account,
    consents: consentRows.map(omitUser),
    assessments: assessmentRows.map((a) => ({
      ...omitUser(a),
      trainings: trainings
        .filter((t) => t.assessmentId === a.id)
        .map(({ type, timesPerWeek, avgMinutes }) => ({ type, timesPerWeek, avgMinutes })),
    })),
    targets: targetRows.map(omitUser),
    professionalTargets: professionalRows.map(omitUser),
    ownFoods: ownFoods.map(({ ownerUserId: _owner, searchName: _search, ...food }) => food),
    meals: mealRows.map((m) => ({
      ...omitUser(m),
      items: items
        .filter((i) => i.mealId === m.id)
        .map(({ mealId: _mealId, position: _position, ...item }) => item),
    })),
    weights: weights.map(omitUser),
    measurements: measurements.map(omitUser),
    water: water.map(omitUser),
    workouts: workouts.map(omitUser),
  };
}

export type UserDataExport = Awaited<ReturnType<typeof exportUserData>>;
