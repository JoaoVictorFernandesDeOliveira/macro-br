import { assessmentSchema, mealSchema } from '@macro-br/contracts';
import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  assessmentTrainings,
  assessments,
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
import { deleteUserAccount } from './account.js';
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

async function criarUsuario() {
  const [user] = await db
    .insert(users)
    .values({ email: 'exemplo@macrobr.dev', name: 'Exemplo' })
    .returning();
  if (!user) throw new Error('usuário não criado');
  return user;
}

/** A mesma pessoa de exemplo das telas: 30 anos, 80 kg, 180 cm, perder gordura. */
async function criarAvaliacao(userId: string) {
  const [assessment] = await db
    .insert(assessments)
    .values({
      userId,
      sex: 'male',
      ageYears: 30,
      weightKg: 80,
      heightCm: 180,
      goal: 'lose_fat',
      dailyRoutine: 'mostly_sitting',
    })
    .returning();
  if (!assessment) throw new Error('avaliação não criada');
  return assessment;
}

describe('migrations', () => {
  it('criam todas as tabelas em um banco vazio', async () => {
    const result = await db.execute<{ table_name: string }>(
      "select table_name from information_schema.tables where table_schema = 'public' order by table_name",
    );

    expect(result.rows.map((r) => r.table_name)).toEqual([
      'accounts',
      'assessment_trainings',
      'assessments',
      'consents',
      'foods',
      'meal_items',
      'meals',
      'measurement_entries',
      'professional_targets',
      'sessions',
      'targets',
      'users',
      'verifications',
      'water_entries',
      'weight_entries',
      'workout_entries',
    ]);
  });
});

describe('usuários e consentimento (LGPD)', () => {
  it('cria usuário com tema "system" por padrão e e-mail não verificado', async () => {
    const user = await criarUsuario();

    expect(user.theme).toBe('system');
    expect(user.emailVerified).toBe(false);
  });

  it('não aceita e-mail repetido', async () => {
    await criarUsuario();

    await expect(criarUsuario()).rejects.toThrow();
  });

  it('guarda o consentimento com a versão dos termos', async () => {
    const user = await criarUsuario();
    const [consent] = await db
      .insert(consents)
      .values({
        userId: user.id,
        termsVersion: '2026-12-01',
        acceptedTerms: true,
        acceptedHealthData: true,
      })
      .returning();

    expect(consent?.termsVersion).toBe('2026-12-01');
    expect(consent?.revokedAt).toBeNull();
  });

  it('não guarda consentimento sem os dois aceites', async () => {
    const user = await criarUsuario();

    await expect(
      db.insert(consents).values({
        userId: user.id,
        termsVersion: '2026-12-01',
        acceptedTerms: true,
        acceptedHealthData: false,
      }),
    ).rejects.toThrow();
  });
});

describe('avaliação inicial', () => {
  it('guarda uma avaliação válida pelos contracts', async () => {
    const user = await criarUsuario();
    const assessment = await criarAvaliacao(user.id);

    const comoContrato = {
      sex: assessment.sex,
      ageYears: assessment.ageYears,
      weightKg: assessment.weightKg,
      heightCm: assessment.heightCm,
      goal: assessment.goal,
      dailyRoutine: assessment.dailyRoutine,
      trainings: [],
      healthConditions: assessment.healthConditions,
    };
    expect(assessmentSchema.safeParse(comoContrato).success).toBe(true);
    expect(assessment.healthConditions).toEqual([]);
  });

  it('guarda treinos por tipo (musculação 7x, cardio 5x, esporte 3x)', async () => {
    const user = await criarUsuario();
    const assessment = await criarAvaliacao(user.id);

    await db.insert(assessmentTrainings).values([
      { assessmentId: assessment.id, type: 'resistance', timesPerWeek: 7, avgMinutes: 60 },
      { assessmentId: assessment.id, type: 'cardio', timesPerWeek: 5, avgMinutes: 30 },
      { assessmentId: assessment.id, type: 'sport', timesPerWeek: 3, avgMinutes: 60 },
    ]);

    const rows = await db
      .select()
      .from(assessmentTrainings)
      .where(eq(assessmentTrainings.assessmentId, assessment.id));
    expect(rows.reduce((total, t) => total + t.timesPerWeek, 0)).toBe(15);
  });

  it('não aceita o mesmo tipo de treino duas vezes', async () => {
    const user = await criarUsuario();
    const assessment = await criarAvaliacao(user.id);
    await db
      .insert(assessmentTrainings)
      .values({ assessmentId: assessment.id, type: 'cardio', timesPerWeek: 2, avgMinutes: 30 });

    await expect(
      db
        .insert(assessmentTrainings)
        .values({ assessmentId: assessment.id, type: 'cardio', timesPerWeek: 3, avgMinutes: 45 }),
    ).rejects.toThrow();
  });

  it('não aceita mais de 14 treinos por semana do mesmo tipo', async () => {
    const user = await criarUsuario();
    const assessment = await criarAvaliacao(user.id);

    await expect(
      db
        .insert(assessmentTrainings)
        .values({ assessmentId: assessment.id, type: 'cardio', timesPerWeek: 15, avgMinutes: 30 }),
    ).rejects.toThrow();
  });

  it('não aceita menores de 18 anos', async () => {
    const user = await criarUsuario();

    await expect(
      db.insert(assessments).values({
        userId: user.id,
        sex: 'female',
        ageYears: 17,
        weightKg: 55,
        heightCm: 160,
        goal: 'maintain',
        dailyRoutine: 'on_feet_part',
      }),
    ).rejects.toThrow();
  });

  it('guarda condições de saúde (modo acompanhamento)', async () => {
    const user = await criarUsuario();
    const [assessment] = await db
      .insert(assessments)
      .values({
        userId: user.id,
        sex: 'female',
        ageYears: 40,
        weightKg: 70,
        heightCm: 165,
        goal: 'maintain',
        dailyRoutine: 'mostly_sitting',
        healthConditions: ['diabetes', 'eating_disorder_history'],
      })
      .returning();

    expect(assessment?.healthConditions).toEqual(['diabetes', 'eating_disorder_history']);
  });
});

describe('metas', () => {
  it('guarda a meta com a regra e a versão que a gerou ("meta da época")', async () => {
    const user = await criarUsuario();
    const assessment = await criarAvaliacao(user.id);

    const [target] = await db
      .insert(targets)
      .values({
        userId: user.id,
        assessmentId: assessment.id,
        metric: 'bmr_kcal',
        min: 1602,
        avg: 1780,
        max: 1958,
        ruleId: 'bmr-mifflin-st-jeor',
        ruleVersion: 1,
        validFrom: '2026-12-01',
      })
      .returning();

    expect(target).toMatchObject({ avg: 1780, ruleId: 'bmr-mifflin-st-jeor', ruleVersion: 1 });
  });

  it('não aceita faixa com a média fora de mín–máx', async () => {
    const user = await criarUsuario();
    const assessment = await criarAvaliacao(user.id);

    await expect(
      db.insert(targets).values({
        userId: user.id,
        assessmentId: assessment.id,
        metric: 'bmr_kcal',
        min: 1602,
        avg: 2000,
        max: 1958,
        ruleId: 'bmr-mifflin-st-jeor',
        ruleVersion: 1,
        validFrom: '2026-12-01',
      }),
    ).rejects.toThrow();
  });

  it('guarda metas do profissional com campos vazios', async () => {
    const user = await criarUsuario();
    const [target] = await db
      .insert(professionalTargets)
      .values({
        userId: user.id,
        setBy: 'nutritionist',
        proteinGramsPerDay: 70,
        showCalories: false,
      })
      .returning();

    expect(target?.kcalPerDay).toBeNull();
    expect(target?.proteinGramsPerDay).toBe(70);
  });
});

describe('alimentos e refeições', () => {
  async function criarAlimentos() {
    await db.insert(foods).values([
      {
        id: 'taco:pao-frances',
        source: 'taco',
        name: 'Pão francês',
        kcalPer100g: 300,
        proteinPer100g: 8,
      },
      {
        id: 'taco:ovo-galinha-inteiro',
        source: 'taco',
        name: 'Ovo de galinha, inteiro',
        kcalPer100g: 143,
        proteinPer100g: 13,
      },
    ]);
  }

  it('guarda uma refeição válida pelos contracts, com modo de preparo', async () => {
    const user = await criarUsuario();
    await criarAlimentos();
    const [meal] = await db
      .insert(meals)
      .values({ userId: user.id, date: '2026-12-01', type: 'breakfast', status: 'eaten' })
      .returning();
    if (!meal) throw new Error('refeição não criada');

    await db.insert(mealItems).values([
      { mealId: meal.id, foodId: 'taco:pao-frances', quantityGrams: 50 },
      {
        mealId: meal.id,
        foodId: 'taco:ovo-galinha-inteiro',
        quantityGrams: 150,
        preparation: 'with_butter',
      },
    ]);

    const items = await db.select().from(mealItems).where(eq(mealItems.mealId, meal.id));
    const comoContrato = {
      date: meal.date,
      type: meal.type,
      status: meal.status,
      items: items.map((i) => ({
        foodId: i.foodId,
        quantityGrams: i.quantityGrams,
        ...(i.preparation ? { preparation: i.preparation } : {}),
      })),
    };
    expect(mealSchema.safeParse(comoContrato).success).toBe(true);
  });

  it('alimento do usuário precisa ter dono; alimento da TACO não pode ter', async () => {
    const user = await criarUsuario();

    await expect(
      db.insert(foods).values({
        id: 'user:sem-dono',
        source: 'user',
        name: 'Bolo da vó',
        kcalPer100g: 350,
        proteinPer100g: 5,
      }),
    ).rejects.toThrow();
    await expect(
      db.insert(foods).values({
        id: 'taco:com-dono',
        source: 'taco',
        name: 'Arroz',
        ownerUserId: user.id,
        kcalPer100g: 128,
        proteinPer100g: 2.5,
      }),
    ).rejects.toThrow();
  });

  it('não deixa apagar um alimento usado em refeições', async () => {
    const user = await criarUsuario();
    await criarAlimentos();
    const [meal] = await db
      .insert(meals)
      .values({ userId: user.id, date: '2026-12-01', type: 'lunch', status: 'eaten' })
      .returning();
    if (!meal) throw new Error('refeição não criada');
    await db
      .insert(mealItems)
      .values({ mealId: meal.id, foodId: 'taco:pao-frances', quantityGrams: 50 });

    await expect(db.delete(foods).where(eq(foods.id, 'taco:pao-frances'))).rejects.toThrow();
  });
});

describe('registros do dia', () => {
  it('guarda pesagem, medidas, água e treino', async () => {
    const user = await criarUsuario();

    await db
      .insert(weightEntries)
      .values({ userId: user.id, date: '2026-12-01', weightKg: 79.4, fasting: true });
    await db
      .insert(measurementEntries)
      .values({ userId: user.id, date: '2026-12-01', waistCm: 90 });
    await db.insert(waterEntries).values({ userId: user.id, date: '2026-12-01', milliliters: 250 });
    await db
      .insert(workoutEntries)
      .values({ userId: user.id, date: '2026-12-01', type: 'resistance', minutes: 60 });

    const [weight] = await db.select().from(weightEntries).where(eq(weightEntries.userId, user.id));
    expect(weight?.weightKg).toBe(79.4);
  });

  it('não aceita medidas sem nenhum valor', async () => {
    const user = await criarUsuario();

    await expect(
      db.insert(measurementEntries).values({ userId: user.id, date: '2026-12-01' }),
    ).rejects.toThrow();
  });
});

describe('excluir conta (LGPD)', () => {
  it('não apaga os dados de outros usuários', async () => {
    const user = await criarUsuario();
    const [outro] = await db
      .insert(users)
      .values({ email: 'outra@macrobr.dev', name: 'Outra' })
      .returning();
    if (!outro) throw new Error('usuário não criado');
    await db
      .insert(weightEntries)
      .values({ userId: outro.id, date: '2026-12-01', weightKg: 60, fasting: true });

    await deleteUserAccount(db, user.id);

    expect(await db.select().from(users)).toHaveLength(1);
    expect(await db.select().from(weightEntries)).toHaveLength(1);
  });

  it('apagar o usuário apaga todos os dados dele', async () => {
    const user = await criarUsuario();
    const assessment = await criarAvaliacao(user.id);
    await db
      .insert(assessmentTrainings)
      .values({ assessmentId: assessment.id, type: 'resistance', timesPerWeek: 4, avgMinutes: 60 });
    await db.insert(consents).values({
      userId: user.id,
      termsVersion: '2026-12-01',
      acceptedTerms: true,
      acceptedHealthData: true,
    });
    await db
      .insert(weightEntries)
      .values({ userId: user.id, date: '2026-12-01', weightKg: 79.4, fasting: true });
    await db.insert(foods).values({
      id: 'user:bolo-da-vo',
      source: 'user',
      ownerUserId: user.id,
      name: 'Bolo da vó',
      kcalPer100g: 350,
      proteinPer100g: 5,
    });
    const [meal] = await db
      .insert(meals)
      .values({ userId: user.id, date: '2026-12-01', type: 'afternoon_snack', status: 'eaten' })
      .returning();
    if (!meal) throw new Error('refeição não criada');
    await db
      .insert(mealItems)
      .values({ mealId: meal.id, foodId: 'user:bolo-da-vo', quantityGrams: 80 });

    await deleteUserAccount(db, user.id);

    expect(await db.select().from(assessments)).toEqual([]);
    expect(await db.select().from(assessmentTrainings)).toEqual([]);
    expect(await db.select().from(consents)).toEqual([]);
    expect(await db.select().from(weightEntries)).toEqual([]);
    expect(await db.select().from(foods)).toEqual([]);
    expect(await db.select().from(meals)).toEqual([]);
    expect(await db.select().from(mealItems)).toEqual([]);
  });
});
