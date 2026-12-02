import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { App } from '../app.js';
import { createTestApp, request, signUp } from '../test-utils.js';
import { daysBetween } from './tracking.js';

interface Day {
  date: string;
  weights: { id: string; weightKg: number; fasting: boolean }[];
  measurements: { id: string; waistCm: number | null; hipCm: number | null }[];
  water: { totalMilliliters: number; entries: { id: string; milliliters: number }[] };
  workouts: { totalMinutes: number; entries: { id: string; type: string; minutes: number }[] };
}

let app: App;
let close: () => Promise<void>;
let cookie: string;

beforeEach(async () => {
  ({ app, close } = await createTestApp());
  cookie = await signUp(app);
});

afterEach(async () => {
  await close();
});

async function criar(tipo: string, body: unknown, sessao = cookie): Promise<string> {
  const res = await request(app, 'POST', `/v1/registros/${tipo}`, body, sessao);
  expect(res.status).toBe(201);
  return ((await res.json()) as { id: string }).id;
}

async function dia(data: string, sessao = cookie): Promise<Day> {
  const res = await request(app, 'GET', `/v1/registros?data=${data}`, undefined, sessao);
  expect(res.status).toBe(200);
  return (await res.json()) as Day;
}

describe('registros do dia', () => {
  it('guarda peso, medidas, água e treinos e devolve tudo no GET do dia', async () => {
    await criar('peso', { date: '2026-12-01', weightKg: 79.4, fasting: true });
    await criar('medidas', { date: '2026-12-01', waistCm: 90 });
    await criar('agua', { date: '2026-12-01', milliliters: 250 });
    await criar('agua', { date: '2026-12-01', milliliters: 500 });
    await criar('treinos', { date: '2026-12-01', type: 'resistance', minutes: 60 });
    await criar('treinos', { date: '2026-12-01', type: 'cardio', minutes: 30 });

    const d = await dia('2026-12-01');

    expect(d.weights).toMatchObject([{ weightKg: 79.4, fasting: true }]);
    expect(d.measurements).toMatchObject([{ waistCm: 90, hipCm: null }]);
    expect(d.water.totalMilliliters).toBe(750);
    expect(d.water.entries).toHaveLength(2);
    expect(d.workouts.totalMinutes).toBe(90);
  });

  it('separa os registros por dia', async () => {
    await criar('agua', { date: '2026-12-01', milliliters: 250 });
    await criar('agua', { date: '2026-12-02', milliliters: 1000 });

    expect((await dia('2026-12-01')).water.totalMilliliters).toBe(250);
    expect((await dia('2026-12-02')).water.totalMilliliters).toBe(1000);
  });

  it('dia sem registros volta vazio', async () => {
    const d = await dia('2026-12-01');

    expect(d.weights).toEqual([]);
    expect(d.water).toEqual({ totalMilliliters: 0, entries: [] });
    expect(d.workouts).toEqual({ totalMinutes: 0, entries: [] });
  });

  it('rejeita registros inválidos pelos contracts', async () => {
    const casos: [string, unknown][] = [
      ['peso', { date: '2026-12-01', weightKg: 10, fasting: true }],
      ['medidas', { date: '2026-12-01' }],
      ['agua', { date: '2026-12-01', milliliters: 5000 }],
      ['treinos', { date: '2026-12-01', type: 'yoga', minutes: 30 }],
      ['agua', { date: '01/12/2026', milliliters: 250 }],
    ];
    for (const [tipo, body] of casos) {
      expect((await request(app, 'POST', `/v1/registros/${tipo}`, body, cookie)).status).toBe(400);
    }
  });

  it('rejeita data inválida na consulta do dia', async () => {
    expect((await request(app, 'GET', '/v1/registros?data=ontem', undefined, cookie)).status).toBe(
      400,
    );
  });

  it('sem login responde 401', async () => {
    expect((await request(app, 'GET', '/v1/registros?data=2026-12-01')).status).toBe(401);
    expect(
      (await request(app, 'POST', '/v1/registros/agua', { date: '2026-12-01', milliliters: 250 }))
        .status,
    ).toBe(401);
  });

  it('cada usuário só vê os próprios registros', async () => {
    await criar('agua', { date: '2026-12-01', milliliters: 250 });
    const outro = await signUp(app, 'outra@macrobr.dev');

    expect((await dia('2026-12-01', outro)).water.totalMilliliters).toBe(0);
  });
});

describe('DELETE /v1/registros/{tipo}/{id}', () => {
  it('apaga um registro do próprio usuário', async () => {
    const id = await criar('agua', { date: '2026-12-01', milliliters: 250 });

    const res = await request(app, 'DELETE', `/v1/registros/agua/${id}`, undefined, cookie);

    expect(res.status).toBe(204);
    expect((await dia('2026-12-01')).water.entries).toEqual([]);
  });

  it('não deixa apagar o registro de outra pessoa', async () => {
    const id = await criar('peso', { date: '2026-12-01', weightKg: 79.4, fasting: true });
    const outro = await signUp(app, 'outra@macrobr.dev');

    const res = await request(app, 'DELETE', `/v1/registros/peso/${id}`, undefined, outro);

    expect(res.status).toBe(404);
    expect((await dia('2026-12-01')).weights).toHaveLength(1);
  });

  it('id com o tipo errado não apaga nada', async () => {
    const id = await criar('agua', { date: '2026-12-01', milliliters: 250 });

    expect(
      (await request(app, 'DELETE', `/v1/registros/peso/${id}`, undefined, cookie)).status,
    ).toBe(404);
    expect((await dia('2026-12-01')).water.entries).toHaveLength(1);
  });

  it('rejeita tipo desconhecido e id que não é UUID', async () => {
    expect(
      (
        await request(
          app,
          'DELETE',
          '/v1/registros/refeicao/00000000-0000-4000-8000-000000000000',
          undefined,
          cookie,
        )
      ).status,
    ).toBe(400);
    expect((await request(app, 'DELETE', '/v1/registros/agua/123', undefined, cookie)).status).toBe(
      400,
    );
  });
});

describe('GET /v1/registros/peso (histórico)', () => {
  it('devolve as pesagens do intervalo em ordem de data', async () => {
    await criar('peso', { date: '2026-11-30', weightKg: 79.8, fasting: true });
    await criar('peso', { date: '2026-11-28', weightKg: 80.2, fasting: true });
    await criar('peso', { date: '2026-12-01', weightKg: 79.4, fasting: true });
    await criar('peso', { date: '2026-10-01', weightKg: 82, fasting: true });

    const res = await request(
      app,
      'GET',
      '/v1/registros/peso?de=2026-11-28&ate=2026-12-01',
      undefined,
      cookie,
    );
    const body = (await res.json()) as { date: string; weightKg: number }[];

    expect(body.map((p) => [p.date, p.weightKg])).toEqual([
      ['2026-11-28', 80.2],
      ['2026-11-30', 79.8],
      ['2026-12-01', 79.4],
    ]);
  });

  it('rejeita intervalo invertido e maior que um ano', async () => {
    expect(
      (
        await request(
          app,
          'GET',
          '/v1/registros/peso?de=2026-12-01&ate=2026-11-01',
          undefined,
          cookie,
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await request(
          app,
          'GET',
          '/v1/registros/peso?de=2025-01-01&ate=2026-12-01',
          undefined,
          cookie,
        )
      ).status,
    ).toBe(400);
  });
});

describe('daysBetween', () => {
  it('conta os dias entre duas datas, inclusive na virada do ano', () => {
    expect(daysBetween('2026-12-01', '2026-12-01')).toBe(0);
    expect(daysBetween('2026-12-25', '2027-01-01')).toBe(7);
    expect(daysBetween('2026-12-01', '2026-11-30')).toBe(-1);
  });
});
