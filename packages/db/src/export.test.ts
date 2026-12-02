import { getTableName, is } from 'drizzle-orm';
import { PgTable } from 'drizzle-orm/pg-core';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { EXPORT_EXCLUDED_TABLES, EXPORTED_TABLES, exportUserData } from './export.js';
import { seedTacoFoods } from './foods.js';
import * as schema from './schema/index.js';
import {
  accounts,
  assessments,
  assessmentTrainings,
  consents,
  foods,
  mealItems,
  meals,
  sessions,
  targets,
  users,
  waterEntries,
  weightEntries,
} from './schema/index.js';
import { createTestDb, type TestDb } from './testing.js';

let db: TestDb;
let close: () => Promise<void>;

beforeEach(async () => {
  const test = await createTestDb();
  db = test.db;
  close = () => test.client.close();
});

afterEach(async () => {
  await close();
});

async function criarUsuario(email: string) {
  const [user] = await db.insert(users).values({ email, name: 'Exemplo' }).returning();
  if (!user) throw new Error('usuário não criado');
  return user;
}

describe('cobertura das tabelas', () => {
  it('toda tabela do schema é exportada ou está na lista de excluídas, com motivo', () => {
    const tables = Object.values(schema)
      .filter((value) => is(value, PgTable))
      .map((table) => getTableName(table as PgTable))
      .sort();
    const decided = [
      ...Object.keys(EXPORTED_TABLES),
      ...Object.keys(EXPORT_EXCLUDED_TABLES),
    ].sort();

    expect(tables).toEqual(decided);
  });
});

describe('exportUserData', () => {
  it('exporta os dados do usuário, sem o id repetido em cada linha', async () => {
    await seedTacoFoods(db);
    const user = await criarUsuario('exemplo@macrobr.dev');
    await db.insert(consents).values({
      userId: user.id,
      termsVersion: '2026-12-01',
      acceptedTerms: true,
      acceptedHealthData: true,
    });
    const [assessment] = await db
      .insert(assessments)
      .values({
        userId: user.id,
        sex: 'male',
        ageYears: 30,
        weightKg: 80,
        heightCm: 180,
        goal: 'lose_fat',
        dailyRoutine: 'mostly_sitting',
      })
      .returning();
    if (!assessment) throw new Error('avaliação não criada');
    await db
      .insert(assessmentTrainings)
      .values({ assessmentId: assessment.id, type: 'resistance', timesPerWeek: 4, avgMinutes: 60 });
    await db.insert(targets).values({
      userId: user.id,
      assessmentId: assessment.id,
      metric: 'bmr_kcal',
      min: 1602,
      avg: 1780,
      max: 1958,
      ruleId: 'bmr-mifflin-st-jeor',
      ruleVersion: 1,
      validFrom: '2026-12-01',
    });
    await db.insert(foods).values({
      id: 'user:bolo',
      source: 'user',
      ownerUserId: user.id,
      name: 'Bolo da vó',
      searchName: 'bolo da vo',
      kcalPer100g: 350,
      proteinPer100g: 5,
    });
    const [meal] = await db
      .insert(meals)
      .values({ userId: user.id, date: '2026-12-01', type: 'lunch', status: 'eaten' })
      .returning();
    if (!meal) throw new Error('refeição não criada');
    await db.insert(mealItems).values([
      { mealId: meal.id, foodId: 'taco:3', quantityGrams: 200, position: 0 },
      { mealId: meal.id, foodId: 'user:bolo', quantityGrams: 80, position: 1 },
    ]);
    await db
      .insert(weightEntries)
      .values({ userId: user.id, date: '2026-12-01', weightKg: 80, fasting: true });
    await db.insert(waterEntries).values({ userId: user.id, date: '2026-12-01', milliliters: 500 });

    const data = await exportUserData(db, user.id, new Date('2026-12-02T12:00:00Z'));

    expect(data).toMatchObject({
      format: 'macrobr-export',
      formatVersion: 1,
      exportedAt: '2026-12-02T12:00:00.000Z',
      account: { name: 'Exemplo', email: 'exemplo@macrobr.dev', theme: 'system' },
      consents: [{ termsVersion: '2026-12-01', acceptedTerms: true, acceptedHealthData: true }],
      assessments: [
        {
          weightKg: 80,
          goal: 'lose_fat',
          trainings: [{ type: 'resistance', timesPerWeek: 4, avgMinutes: 60 }],
        },
      ],
      targets: [{ metric: 'bmr_kcal', avg: 1780, ruleId: 'bmr-mifflin-st-jeor' }],
      ownFoods: [{ id: 'user:bolo', name: 'Bolo da vó', kcalPer100g: 350 }],
      meals: [
        {
          date: '2026-12-01',
          type: 'lunch',
          items: [
            { foodId: 'taco:3', foodName: 'Arroz, tipo 1, cozido', quantityGrams: 200 },
            { foodId: 'user:bolo', foodName: 'Bolo da vó', quantityGrams: 80 },
          ],
        },
      ],
      weights: [{ date: '2026-12-01', weightKg: 80, fasting: true }],
      water: [{ date: '2026-12-01', milliliters: 500 }],
      measurements: [],
      workouts: [],
      professionalTargets: [],
    });
    expect(JSON.stringify(data)).not.toContain(user.id);
  });

  it('não exporta senha, sessões nem dados de outro usuário', async () => {
    const user = await criarUsuario('exemplo@macrobr.dev');
    const outro = await criarUsuario('outro@macrobr.dev');
    await db.insert(accounts).values({
      id: crypto.randomUUID(),
      userId: user.id,
      accountId: user.id,
      providerId: 'credential',
      password: 'hash-secreto-da-senha',
    });
    await db.insert(sessions).values({
      id: crypto.randomUUID(),
      userId: user.id,
      token: 'token-secreto-da-sessao',
      expiresAt: new Date('2027-01-01T00:00:00Z'),
    });
    await db
      .insert(waterEntries)
      .values({ userId: outro.id, date: '2026-12-01', milliliters: 999 });

    const data = await exportUserData(db, user.id);
    const texto = JSON.stringify(data);

    expect(texto).not.toContain('hash-secreto-da-senha');
    expect(texto).not.toContain('token-secreto-da-sessao');
    expect(texto).not.toContain('outro@macrobr.dev');
    expect(data.water).toEqual([]);
  });

  it('usuário sem registros: listas vazias', async () => {
    const user = await criarUsuario('novo@macrobr.dev');

    const data = await exportUserData(db, user.id);

    expect(data.meals).toEqual([]);
    expect(data.assessments).toEqual([]);
    expect(data.ownFoods).toEqual([]);
  });

  it('usuário que não existe: erro', async () => {
    await expect(exportUserData(db, '00000000-0000-4000-8000-000000000000')).rejects.toThrow(
      'Usuário não encontrado',
    );
  });
});
