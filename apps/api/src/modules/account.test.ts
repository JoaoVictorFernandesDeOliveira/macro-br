import { CURRENT_TERMS_VERSION, type Assessment } from '@macro-br/contracts';
import { accounts, seedTacoFoods, sessions } from '@macro-br/db';
import type { TestDb } from '@macro-br/db/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { App } from '../app.js';
import { createTestApp, request, signUp } from '../test-utils.js';
import { todayInBrazil } from '../today.js';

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

describe('GET /v1/conta/exportar', () => {
  it('pede login', async () => {
    expect((await request(app, 'GET', '/v1/conta/exportar')).status).toBe(401);
  });

  it('baixa um JSON com tudo o que o usuário registrou', async () => {
    await request(app, 'POST', '/v1/avaliacao', exemplo, cookie);
    await request(
      app,
      'POST',
      '/v1/refeicoes',
      {
        date: '2026-12-01',
        type: 'lunch',
        status: 'eaten',
        items: [{ foodId: 'taco:3', quantityGrams: 200 }],
      },
      cookie,
    );
    await request(
      app,
      'POST',
      '/v1/registros/agua',
      { date: '2026-12-01', milliliters: 500 },
      cookie,
    );

    const res = await request(app, 'GET', '/v1/conta/exportar', undefined, cookie);

    expect(res.status).toBe(200);
    expect(res.headers.get('content-disposition')).toBe(
      `attachment; filename="macrobr-dados-${todayInBrazil()}.json"`,
    );
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.json()).toMatchObject({
      format: 'macrobr-export',
      account: { email: 'exemplo@macrobr.dev', name: 'Exemplo' },
      consents: [{ termsVersion: CURRENT_TERMS_VERSION, acceptedHealthData: true }],
      assessments: [{ goal: 'lose_fat', trainings: [{ type: 'resistance' }] }],
      meals: [{ items: [{ foodId: 'taco:3', foodName: 'Arroz, tipo 1, cozido' }] }],
      water: [{ milliliters: 500 }],
    });
  });

  it('não leva a senha nem o token da sessão', async () => {
    const [conta] = await db.select().from(accounts);
    const [sessao] = await db.select().from(sessions);

    const res = await request(app, 'GET', '/v1/conta/exportar', undefined, cookie);
    const texto = await res.text();

    expect(conta?.password).toBeTruthy();
    expect(texto).not.toContain(conta?.password ?? '');
    expect(texto).not.toContain(sessao?.token ?? '');
    expect(texto).not.toContain('senha-forte-123');
  });

  it('cada pessoa baixa só os próprios dados', async () => {
    const outro = await signUp(app, 'outro@macrobr.dev');
    await request(
      app,
      'POST',
      '/v1/registros/agua',
      { date: '2026-12-01', milliliters: 777 },
      outro,
    );

    const res = await request(app, 'GET', '/v1/conta/exportar', undefined, cookie);
    const data = (await res.json()) as { account: { email: string }; water: unknown[] };

    expect(data.account.email).toBe('exemplo@macrobr.dev');
    expect(data.water).toEqual([]);
  });
});
