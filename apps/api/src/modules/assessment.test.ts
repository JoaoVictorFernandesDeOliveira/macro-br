import type { Assessment } from '@macro-br/contracts';
import { targets } from '@macro-br/db';
import type { TestDb } from '@macro-br/db/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { App } from '../app.js';
import { createTestApp, request, signUp } from '../test-utils.js';
import { todayInBrazil } from '../today.js';
import { calculateTargets } from './assessment.js';

/** A pessoa de exemplo das telas e dos testes do packages/core. */
const exemplo: Assessment = {
  sex: 'male',
  ageYears: 30,
  weightKg: 80,
  heightCm: 180,
  goal: 'lose_fat',
  dailyRoutine: 'mostly_sitting',
  trainings: [{ type: 'resistance', timesPerWeek: 4, avgMinutes: 60 }],
  healthConditions: [],
};

interface Result {
  assessmentId: string;
  monitoringMode: boolean;
  hidesCaloriesByDefault: boolean;
  targets: {
    metric: string;
    min: number;
    avg: number;
    max: number;
    rule: { id: string; version: number };
    why: { title: string; references: string[] };
  }[];
  warnings: string[];
}

let app: App;
let db: TestDb;
let close: () => Promise<void>;
let cookie: string;

beforeEach(async () => {
  ({ app, db, close } = await createTestApp());
  cookie = await signUp(app);
});

afterEach(async () => {
  await close();
});

describe('calculateTargets', () => {
  it('calcula TMB, gasto do dia e proteína mínima para quem faz musculação', () => {
    const { targets: t } = calculateTargets(exemplo);

    expect(t.map((x) => x.metric)).toEqual([
      'bmr_kcal',
      'energy_kcal',
      'intake_kcal',
      'weekly_loss_kg',
      'protein_g',
    ]);
  });

  it('meta de calorias para perder gordura: gasto médio − 440 a 880 kcal (0,4–0,8 kg/semana)', () => {
    const t = calculateTargets(exemplo).targets;
    const get = 1780 * 1.545 + 1200 / 7;

    expect(t.find((x) => x.metric === 'intake_kcal')).toMatchObject({
      ruleId: 'calorie-target-by-goal',
      ruleVersion: 1,
    });
    const intake = t.find((x) => x.metric === 'intake_kcal');
    expect(intake?.min).toBeCloseTo(get - 880, 6);
    expect(intake?.avg).toBeCloseTo(get - 660, 6);
    expect(intake?.max).toBeCloseTo(get - 440, 6);
    const loss = t.find((x) => x.metric === 'weekly_loss_kg');
    expect(loss?.avg).toBeCloseTo(0.6, 6);
  });

  it('outros objetivos não têm meta de perda semanal', () => {
    const t = calculateTargets({ ...exemplo, goal: 'gain_muscle' }).targets;

    expect(t.map((x) => x.metric)).not.toContain('weekly_loss_kg');
    expect(t.find((x) => x.metric === 'intake_kcal')?.avg).toBeCloseTo(
      (1780 * 1.545 + 1200 / 7) * 1.15,
      6,
    );
  });

  it('gasto do dia: TMB × PAL da rotina + musculação 4x de 60 min', () => {
    const energy = calculateTargets(exemplo).targets.find((x) => x.metric === 'energy_kcal');

    expect(energy).toMatchObject({ ruleId: 'tdee-factorial', ruleVersion: 1 });
    expect(energy?.min).toBeCloseTo(1602 * 1.4 + (2.5 * 80 * 4) / 7, 6);
    expect(energy?.avg).toBeCloseTo(1780 * 1.545 + (3.75 * 80 * 4) / 7, 6);
    expect(energy?.max).toBeCloseTo(1958 * 1.69 + (5 * 80 * 4) / 7, 6);
  });

  it('sem musculação, não aplica a regra de proteína para musculação', () => {
    const { targets: t } = calculateTargets({ ...exemplo, trainings: [] });

    expect(t.map((x) => x.metric)).toEqual([
      'bmr_kcal',
      'energy_kcal',
      'intake_kcal',
      'weekly_loss_kg',
    ]);
  });

  it('com condição de saúde, não calcula nenhuma meta', () => {
    expect(calculateTargets({ ...exemplo, healthConditions: ['diabetes'] }).targets).toEqual([]);
  });
});

describe('POST /v1/avaliacao', () => {
  it('salva a avaliação e devolve as metas iguais às do packages/core', async () => {
    const res = await request(app, 'POST', '/v1/avaliacao', exemplo, cookie);

    expect(res.status).toBe(201);
    const body = (await res.json()) as Result;
    expect(body.monitoringMode).toBe(false);
    expect(body.warnings).toEqual([]);

    const bmr = body.targets.find((t) => t.metric === 'bmr_kcal');
    expect(bmr?.avg).toBeCloseTo(1780, 6);
    expect(bmr?.min).toBeCloseTo(1602, 6);
    expect(bmr?.max).toBeCloseTo(1958, 6);
    expect(bmr?.rule).toEqual({ id: 'bmr-mifflin-st-jeor', version: 1 });
    expect(bmr?.why.references[0]).toContain('doi:10.1093/ajcn/51.2.241');

    const protein = body.targets.find((t) => t.metric === 'protein_g');
    expect(protein?.avg).toBeCloseTo(128, 6);
    expect(protein?.why.references[0]).toContain('doi:10.1136/bjsports-2017-097608');

    const energy = body.targets.find((t) => t.metric === 'energy_kcal');
    expect(energy?.avg).toBeCloseTo(1780 * 1.545 + 1200 / 7, 6);
    expect(energy?.why.references).toEqual([
      expect.stringContaining('https://www.fao.org/'),
      expect.stringContaining('doi:10.1016/j.jshs.2023.10.010'),
    ]);
  });

  it('guarda as metas no banco com a regra, a versão e a data de hoje', async () => {
    await request(app, 'POST', '/v1/avaliacao', exemplo, cookie);

    const rows = await db.select().from(targets);
    expect(rows).toHaveLength(5);
    expect(rows.every((r) => r.validFrom === todayInBrazil())).toBe(true);
    expect(rows.find((r) => r.metric === 'bmr_kcal')).toMatchObject({
      ruleId: 'bmr-mifflin-st-jeor',
      ruleVersion: 1,
    });
  });

  it('avisa quando a idade está fora da população do estudo da TMB', async () => {
    const res = await request(app, 'POST', '/v1/avaliacao', { ...exemplo, ageYears: 80 }, cookie);
    const body = (await res.json()) as Result;

    expect(body.warnings).toEqual(['AGE_OUTSIDE_STUDY_POPULATION']);
  });

  it('com condição de saúde: modo acompanhamento e nenhuma meta', async () => {
    const res = await request(
      app,
      'POST',
      '/v1/avaliacao',
      { ...exemplo, healthConditions: ['kidney_disease'] },
      cookie,
    );
    const body = (await res.json()) as Result;

    expect(body.monitoringMode).toBe(true);
    expect(body.targets).toEqual([]);
    expect(await db.select().from(targets)).toEqual([]);
  });

  it('com histórico de transtorno alimentar, as calorias começam escondidas', async () => {
    const res = await request(
      app,
      'POST',
      '/v1/avaliacao',
      { ...exemplo, healthConditions: ['eating_disorder_history'] },
      cookie,
    );

    expect(((await res.json()) as Result).hidesCaloriesByDefault).toBe(true);
  });

  it('rejeita avaliação inválida pelos contracts', async () => {
    const res = await request(app, 'POST', '/v1/avaliacao', { ...exemplo, ageYears: 16 }, cookie);

    expect(res.status).toBe(400);
  });

  it('sem login responde 401', async () => {
    expect((await request(app, 'POST', '/v1/avaliacao', exemplo)).status).toBe(401);
  });
});

describe('GET /v1/avaliacao/atual', () => {
  it('antes da primeira avaliação responde 404', async () => {
    expect((await request(app, 'GET', '/v1/avaliacao/atual', undefined, cookie)).status).toBe(404);
  });

  it('devolve a avaliação mais recente com os treinos e as metas', async () => {
    await request(app, 'POST', '/v1/avaliacao', exemplo, cookie);
    const reavaliacao: Assessment = {
      ...exemplo,
      weightKg: 78,
      trainings: [
        { type: 'resistance', timesPerWeek: 7, avgMinutes: 60 },
        { type: 'cardio', timesPerWeek: 5, avgMinutes: 30 },
      ],
    };
    await request(app, 'POST', '/v1/avaliacao', reavaliacao, cookie);

    const res = await request(app, 'GET', '/v1/avaliacao/atual', undefined, cookie);
    const body = (await res.json()) as Result & { assessment: Assessment };

    expect(res.status).toBe(200);
    expect(body.assessment.weightKg).toBe(78);
    expect(body.assessment.trainings).toHaveLength(2);
    expect(body.targets.find((t) => t.metric === 'protein_g')?.avg).toBeCloseTo(124.8, 6);
  });

  it('cada usuário só vê a própria avaliação', async () => {
    await request(app, 'POST', '/v1/avaliacao', exemplo, cookie);
    const outro = await signUp(app, 'outra@macrobr.dev');

    expect((await request(app, 'GET', '/v1/avaliacao/atual', undefined, outro)).status).toBe(404);
  });
});

describe('PUT /v1/metas-profissional', () => {
  const metas = {
    setBy: 'nutritionist',
    kcalPerDay: 1900,
    proteinGramsPerDay: 70,
    showCalories: true,
  };

  it('no modo acompanhamento, salva e devolve as metas na avaliação atual', async () => {
    await request(
      app,
      'POST',
      '/v1/avaliacao',
      { ...exemplo, healthConditions: ['diabetes'] },
      cookie,
    );

    const res = await request(app, 'PUT', '/v1/metas-profissional', metas, cookie);
    expect(res.status).toBe(200);

    const atual = await request(app, 'GET', '/v1/avaliacao/atual', undefined, cookie);
    const body = (await atual.json()) as { professionalTargets: unknown };
    expect(body.professionalTargets).toEqual(metas);
  });

  it('sem condição de saúde responde 409 (as metas são calculadas pelo app)', async () => {
    await request(app, 'POST', '/v1/avaliacao', exemplo, cookie);

    expect((await request(app, 'PUT', '/v1/metas-profissional', metas, cookie)).status).toBe(409);
  });

  it('rejeita metas inválidas', async () => {
    await request(
      app,
      'POST',
      '/v1/avaliacao',
      { ...exemplo, healthConditions: ['diabetes'] },
      cookie,
    );

    const res = await request(
      app,
      'PUT',
      '/v1/metas-profissional',
      { ...metas, kcalPerDay: 100 },
      cookie,
    );
    expect(res.status).toBe(400);
  });
});
