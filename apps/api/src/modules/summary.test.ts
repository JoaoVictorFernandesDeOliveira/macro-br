import type { Assessment } from '@macro-br/contracts';
import { seedTacoFoods, targets } from '@macro-br/db';
import type { TestDb } from '@macro-br/db/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { App } from '../app.js';
import { createTestApp, request, signUp } from '../test-utils.js';
import { dateRange, isMonday } from './summary.js';

interface Range {
  min: number;
  avg: number;
  max: number;
}
interface DaySummary {
  date: string;
  monitoringMode: boolean;
  professionalTargets: unknown;
  logged: boolean;
  eaten: { kcal: Range; proteinGrams: Range };
  planned: { kcal: Range; proteinGrams: Range };
  energyExpenditure: Range | null;
  balance: Range | null;
  calorieTarget: Range | null;
  remainingKcal: number | null;
  targetBalance: Range | null;
  protein: { minimumGrams: number | null; remainingGrams: number | null; hit: boolean | null };
  water: { totalMilliliters: number };
  workouts: { totalMinutes: number };
  weightKg: number | null;
  rules: { id: string; version: number }[];
}
interface WeekSummary {
  start: string;
  end: string;
  days: (Omit<DaySummary, 'water' | 'workouts' | 'weightKg' | 'monitoringMode'> & {
    date: string;
  })[];
  totals: {
    loggedDays: number;
    balance: Range | null;
    targetBalance: Range | null;
    estimatedLossKg: Range | null;
    proteinAvgGrams: number | null;
    proteinAvgGramsPerKg: number | null;
    daysProteinHit: number;
  };
  weight: {
    first: { date: string; weightKg: number } | null;
    last: { date: string; weightKg: number } | null;
    changeKg: number | null;
  };
}

/** Homem, 80 kg, 180 cm, 30 anos, sentado, musculação 4x60 min → GET ≈ 2357–2922–3538 kcal. */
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

/** Segunda-feira. */
const SEGUNDA = '2026-11-30';
const TERCA = '2026-12-01';
const QUARTA = '2026-12-02';

let app: App;
let db: TestDb;
let close: () => Promise<void>;
let cookie: string;

beforeEach(async () => {
  ({ app, db, close } = await createTestApp());
  await seedTacoFoods(db);
  cookie = await signUp(app);
});

afterEach(async () => {
  await close();
});

/** Faz a avaliação e coloca as metas como válidas desde 01/11, para os testes não dependerem de hoje. */
async function avaliar(avaliacao: Assessment = exemplo) {
  expect((await request(app, 'POST', '/v1/avaliacao', avaliacao, cookie)).status).toBe(201);
  await db.update(targets).set({ validFrom: '2026-11-01' });
}

async function refeicao(
  date: string,
  items: { foodId: string; quantityGrams: number }[],
  status = 'eaten',
) {
  const res = await request(
    app,
    'POST',
    '/v1/refeicoes',
    { date, type: 'lunch', status, items },
    cookie,
  );
  expect(res.status).toBe(201);
}

/** Café (100 g de pão francês) + almoço (200 g de arroz + 100 g de feijão) = 632 kcal e 17,8 g. */
async function comerSegunda() {
  await refeicao(SEGUNDA, [{ foodId: 'taco:53', quantityGrams: 100 }]);
  await refeicao(SEGUNDA, [
    { foodId: 'taco:3', quantityGrams: 200 },
    { foodId: 'taco:561', quantityGrams: 100 },
  ]);
}

async function resumoDia(data: string, sessao = cookie): Promise<DaySummary> {
  const res = await request(app, 'GET', `/v1/resumo/dia?data=${data}`, undefined, sessao);
  expect(res.status).toBe(200);
  return (await res.json()) as DaySummary;
}

async function resumoSemana(inicio: string): Promise<WeekSummary> {
  const res = await request(app, 'GET', `/v1/resumo/semana?inicio=${inicio}`, undefined, cookie);
  expect(res.status).toBe(200);
  return (await res.json()) as WeekSummary;
}

describe('datas', () => {
  it('gera os 7 dias da semana, passando a virada do mês', () => {
    expect(dateRange(SEGUNDA, 7)).toEqual([
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ]);
  });

  it('reconhece a segunda-feira', () => {
    expect(isMonday(SEGUNDA)).toBe(true);
    expect(isMonday(TERCA)).toBe(false);
  });
});

describe('GET /v1/resumo/dia', () => {
  it('pede login', async () => {
    expect((await request(app, 'GET', `/v1/resumo/dia?data=${SEGUNDA}`)).status).toBe(401);
  });

  it('mostra o comido, o gasto do dia e o saldo em mín–média–máx', async () => {
    await avaliar();
    await comerSegunda();

    const dia = await resumoDia(SEGUNDA);

    expect(dia.logged).toBe(true);
    expect(dia.eaten.kcal).toEqual({ min: 569, avg: 632, max: 695 });
    // GET guardado: 2357,09 / 2921,53 / 3537,59
    expect(dia.energyExpenditure).toEqual({ min: 2357, avg: 2922, max: 3538 });
    // saldo = gasto − comido, no pior caso: 2357,09 − 695 / 2921,53 − 632 / 3537,59 − 569
    expect(dia.balance).toEqual({ min: 1662, avg: 2290, max: 2969 });
  });

  it('mostra a meta de calorias do objetivo e quanto ainda dá para comer', async () => {
    await avaliar();
    await comerSegunda();

    const dia = await resumoDia(SEGUNDA);

    // perder gordura: gasto médio 2921,53 − 880 / 660 / 440
    expect(dia.calorieTarget).toEqual({ min: 2042, avg: 2262, max: 2482 });
    // 2261,53 − 632
    expect(dia.remainingKcal).toBe(1630);
    // saldo que a meta pede: 440 / 660 / 880
    expect(dia.targetBalance).toEqual({ min: 440, avg: 660, max: 880 });
  });

  it('mostra quanto falta para a proteína mínima', async () => {
    await avaliar();
    await comerSegunda();

    expect((await resumoDia(SEGUNDA)).protein).toEqual({
      minimumGrams: 128,
      remainingGrams: 110.2,
      hit: false,
    });
  });

  it('separa o planejado do comido (planejado não entra no saldo)', async () => {
    await avaliar();
    await refeicao(SEGUNDA, [{ foodId: 'taco:409', quantityGrams: 200 }], 'planned');

    const dia = await resumoDia(SEGUNDA);

    expect(dia.logged).toBe(false);
    expect(dia.planned.kcal.avg).toBe(238);
    expect(dia.eaten.kcal.avg).toBe(0);
    expect(dia.balance?.avg).toBe(2922);
  });

  it('junta água, treinos e o último peso do dia', async () => {
    await request(app, 'POST', '/v1/registros/agua', { date: SEGUNDA, milliliters: 500 }, cookie);
    await request(app, 'POST', '/v1/registros/agua', { date: SEGUNDA, milliliters: 300 }, cookie);
    await request(
      app,
      'POST',
      '/v1/registros/treinos',
      { date: SEGUNDA, type: 'resistance', minutes: 60 },
      cookie,
    );
    await request(
      app,
      'POST',
      '/v1/registros/peso',
      { date: SEGUNDA, weightKg: 80.5, fasting: true },
      cookie,
    );

    const dia = await resumoDia(SEGUNDA);

    expect(dia.water.totalMilliliters).toBe(800);
    expect(dia.workouts.totalMinutes).toBe(60);
    expect(dia.weightKg).toBe(80.5);
  });

  it('sem avaliação: mostra o comido, mas sem gasto, saldo nem proteína mínima', async () => {
    await comerSegunda();

    const dia = await resumoDia(SEGUNDA);

    expect(dia.eaten.kcal.avg).toBe(632);
    expect(dia.energyExpenditure).toBeNull();
    expect(dia.balance).toBeNull();
    expect(dia.protein).toEqual({ minimumGrams: null, remainingGrams: null, hit: null });
  });

  it('usa a meta da época: antes da avaliação, não há gasto calculado', async () => {
    await avaliar();

    expect((await resumoDia('2026-10-31')).energyExpenditure).toBeNull();
    expect((await resumoDia('2026-11-01')).energyExpenditure?.avg).toBe(2922);
  });

  it('modo acompanhamento: mostra as metas do profissional e nenhum saldo calculado', async () => {
    await avaliar({ ...exemplo, healthConditions: ['diabetes'] });
    const metas = { setBy: 'doctor', kcalPerDay: 2000, proteinGramsPerDay: 90, showCalories: true };
    await request(app, 'PUT', '/v1/metas-profissional', metas, cookie);
    await comerSegunda();

    const dia = await resumoDia(SEGUNDA);

    expect(dia.monitoringMode).toBe(true);
    expect(dia.professionalTargets).toEqual({ ...metas, waterLitersPerDay: null });
    expect(dia.balance).toBeNull();
    expect(dia.eaten.kcal.avg).toBe(632);
  });

  it('não mostra dados de outro usuário', async () => {
    await comerSegunda();
    const outro = await signUp(app, 'outro@macrobr.dev');

    expect((await resumoDia(SEGUNDA, outro)).eaten.kcal.avg).toBe(0);
  });
});

describe('GET /v1/resumo/semana', () => {
  it('recusa semana que não começa na segunda', async () => {
    const res = await request(app, 'GET', `/v1/resumo/semana?inicio=${TERCA}`, undefined, cookie);
    expect(res.status).toBe(400);
  });

  it('soma o saldo só dos dias registrados e conta os dias com proteína batida', async () => {
    await avaliar();
    await comerSegunda();
    // terça: 600 g de peito de frango = 714 kcal e 129 g de proteína (bate os 128 g)
    await refeicao(TERCA, [{ foodId: 'taco:409', quantityGrams: 600 }]);
    // quarta: só planejado, não conta como dia registrado
    await refeicao(QUARTA, [{ foodId: 'taco:53', quantityGrams: 100 }], 'planned');

    const semana = await resumoSemana(SEGUNDA);

    expect(semana.start).toBe(SEGUNDA);
    expect(semana.end).toBe('2026-12-06');
    expect(semana.days).toHaveLength(7);
    expect(semana.days.map((d) => d.logged)).toEqual([
      true,
      true,
      false,
      false,
      false,
      false,
      false,
    ]);
    // segunda 1662/2290/2969 + terça 1572/2208/2895
    expect(semana.totals).toEqual({
      loggedDays: 2,
      balance: { min: 3234, avg: 4498, max: 5864 },
      // meta de 2 dias registrados: 2 × 440 / 660 / 880
      targetBalance: { min: 880, avg: 1320, max: 1760 },
      // saldo ÷ 7700 kcal/kg
      estimatedLossKg: { min: 0.42, avg: 0.58, max: 0.76 },
      proteinAvgGrams: 73.4,
      proteinAvgGramsPerKg: null,
      daysProteinHit: 1,
    });
  });

  it('mostra a variação do peso e a proteína por kg', async () => {
    await comerSegunda();
    await request(
      app,
      'POST',
      '/v1/registros/peso',
      { date: SEGUNDA, weightKg: 81, fasting: true },
      cookie,
    );
    await request(
      app,
      'POST',
      '/v1/registros/peso',
      { date: '2026-12-04', weightKg: 80.2, fasting: true },
      cookie,
    );

    const semana = await resumoSemana(SEGUNDA);

    expect(semana.weight).toEqual({
      first: { date: SEGUNDA, weightKg: 81 },
      last: { date: '2026-12-04', weightKg: 80.2 },
      changeKg: -0.8,
    });
    // 17,8 g ÷ 80,2 kg
    expect(semana.totals.proteinAvgGramsPerKg).toBe(0.22);
  });

  it('semana vazia: nada registrado, sem saldo e sem médias', async () => {
    const semana = await resumoSemana(SEGUNDA);

    expect(semana.totals).toEqual({
      loggedDays: 0,
      balance: null,
      targetBalance: null,
      estimatedLossKg: null,
      proteinAvgGrams: null,
      proteinAvgGramsPerKg: null,
      daysProteinHit: 0,
    });
    expect(semana.weight.changeKg).toBeNull();
  });
});
