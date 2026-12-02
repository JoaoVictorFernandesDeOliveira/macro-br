import { foods, meals, normalizeForSearch, seedTacoFoods, users } from '@macro-br/db';
import type { TestDb } from '@macro-br/db/testing';
import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { App } from '../app.js';
import { createTestApp, request, signUp } from '../test-utils.js';
import { nutrientsFor } from './meals.js';

interface Range {
  min: number;
  avg: number;
  max: number;
}
interface Totals {
  kcal: Range;
  proteinGrams: Range;
}
interface Day {
  date: string;
  meals: {
    id: string;
    type: string;
    status: string;
    items: {
      foodId: string;
      name: string;
      quantityGrams: number;
      preparation: string | null;
      kcal: number;
      proteinGrams: number;
    }[];
    totals: Totals;
  }[];
  totals: { eaten: Totals; planned: Totals };
  rule: { id: string; version: number; citation: string };
}

const DIA = '2026-12-02';
const ZERO: Totals = {
  kcal: { min: 0, avg: 0, max: 0 },
  proteinGrams: { min: 0, avg: 0, max: 0 },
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

async function registrar(body: unknown, sessao = cookie): Promise<string> {
  const res = await request(app, 'POST', '/v1/refeicoes', body, sessao);
  expect(res.status).toBe(201);
  return ((await res.json()) as { id: string }).id;
}

async function dia(data = DIA, sessao = cookie): Promise<Day> {
  const res = await request(app, 'GET', `/v1/refeicoes?data=${data}`, undefined, sessao);
  expect(res.status).toBe(200);
  return (await res.json()) as Day;
}

/** Almoço: 200 g de arroz (taco:3, 128 kcal e 2,5 g/100 g) + 100 g de feijão (taco:561, 76 kcal e 4,8 g). */
const almoco = {
  date: DIA,
  type: 'lunch',
  status: 'eaten',
  items: [
    { foodId: 'taco:3', quantityGrams: 200, preparation: 'cooked' },
    { foodId: 'taco:561', quantityGrams: 100 },
  ],
};

/** Café: 100 g de pão francês (taco:53, 300 kcal e 8 g/100 g). */
const cafe = {
  date: DIA,
  type: 'breakfast',
  status: 'eaten',
  items: [{ foodId: 'taco:53', quantityGrams: 100 }],
};

/** Jantar planejado: 200 g de peito de frango cru (taco:409, 119 kcal e 21,5 g/100 g). */
const jantarPlanejado = {
  date: DIA,
  type: 'dinner',
  status: 'planned',
  items: [{ foodId: 'taco:409', quantityGrams: 200, preparation: 'grilled' }],
};

describe('nutrientsFor', () => {
  it('calcula pela quantidade em gramas', () => {
    expect(nutrientsFor(50, { kcalPer100g: 300, proteinPer100g: 8 })).toEqual({
      kcal: 150,
      proteinGrams: 4,
    });
  });
});

describe('refeições', () => {
  it('pede login', async () => {
    expect((await request(app, 'POST', '/v1/refeicoes', almoco)).status).toBe(401);
    expect((await request(app, 'GET', `/v1/refeicoes?data=${DIA}`)).status).toBe(401);
  });

  it('calcula cada alimento e o total da refeição com faixa de ±10%', async () => {
    await registrar(almoco);

    const [refeicao] = (await dia()).meals;

    expect(refeicao?.items).toEqual([
      {
        foodId: 'taco:3',
        name: 'Arroz, tipo 1, cozido',
        quantityGrams: 200,
        preparation: 'cooked',
        kcal: 256,
        proteinGrams: 5,
        id: expect.any(String),
      },
      {
        foodId: 'taco:561',
        name: 'Feijão, carioca, cozido',
        quantityGrams: 100,
        preparation: null,
        kcal: 76,
        proteinGrams: 4.8,
        id: expect.any(String),
      },
    ]);
    expect(refeicao?.totals).toEqual({
      kcal: { min: 299, avg: 332, max: 365 },
      proteinGrams: { min: 8.8, avg: 9.8, max: 10.8 },
    });
  });

  it('ordena pelo tipo (café antes do almoço), mesmo registrando fora de ordem', async () => {
    await registrar(almoco);
    await registrar(cafe);

    expect((await dia()).meals.map((m) => m.type)).toEqual(['breakfast', 'lunch']);
  });

  it('separa o total comido do planejado', async () => {
    await registrar(cafe);
    await registrar(almoco);
    await registrar(jantarPlanejado);

    const { totals } = await dia();

    expect(totals.eaten).toEqual({
      kcal: { min: 569, avg: 632, max: 695 },
      proteinGrams: { min: 16, avg: 17.8, max: 19.6 },
    });
    expect(totals.planned).toEqual({
      kcal: { min: 214, avg: 238, max: 262 },
      proteinGrams: { min: 38.7, avg: 43, max: 47.3 },
    });
  });

  it('informa a regra da margem de erro e a fonte', async () => {
    const { rule } = await dia();

    expect(rule).toMatchObject({ id: 'food-composition-uncertainty', version: 1 });
    expect(rule.citation).toContain('Levine JA');
  });

  it('dia sem refeições volta zerado', async () => {
    expect(await dia()).toMatchObject({ meals: [], totals: { eaten: ZERO, planned: ZERO } });
  });

  it('marca o jantar planejado como comido', async () => {
    const id = await registrar(jantarPlanejado);

    const res = await request(app, 'PATCH', `/v1/refeicoes/${id}`, { status: 'eaten' }, cookie);

    expect(res.status).toBe(204);
    const { totals } = await dia();
    expect(totals.eaten.kcal.avg).toBe(238);
    expect(totals.planned).toEqual(ZERO);
  });

  it('apaga a refeição', async () => {
    const id = await registrar(almoco);

    expect((await request(app, 'DELETE', `/v1/refeicoes/${id}`, undefined, cookie)).status).toBe(
      204,
    );
    expect((await dia()).meals).toEqual([]);
  });

  describe('validação', () => {
    it('recusa alimento que não existe, dizendo qual', async () => {
      const res = await request(
        app,
        'POST',
        '/v1/refeicoes',
        { ...cafe, items: [{ foodId: 'taco:9999', quantityGrams: 100 }] },
        cookie,
      );

      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({
        error: 'alimento_nao_encontrado',
        foodIds: ['taco:9999'],
      });
    });

    it.each([
      ['sem alimentos', { ...cafe, items: [] }],
      ['quantidade zero', { ...cafe, items: [{ foodId: 'taco:53', quantityGrams: 0 }] }],
      ['mais de 5 kg', { ...cafe, items: [{ foodId: 'taco:53', quantityGrams: 5001 }] }],
      ['tipo inválido', { ...cafe, type: 'ceia' }],
      ['data inválida', { ...cafe, date: '02/12/2026' }],
    ])('recusa %s', async (_, body) => {
      const res = await request(app, 'POST', '/v1/refeicoes', body, cookie);
      expect(res.status).toBe(400);
    });
  });

  describe('dados de outra pessoa', () => {
    it('não usa alimento próprio de outro usuário', async () => {
      await signUp(app, 'outro@macrobr.dev');
      const [outro] = await db.select().from(users).where(eq(users.email, 'outro@macrobr.dev'));
      if (!outro) throw new Error('usuário não criado');
      await db.insert(foods).values({
        id: 'user:receita-do-outro',
        source: 'user',
        ownerUserId: outro.id,
        name: 'Receita do outro',
        searchName: normalizeForSearch('Receita do outro'),
        kcalPer100g: 200,
        proteinPer100g: 10,
      });

      const res = await request(
        app,
        'POST',
        '/v1/refeicoes',
        { ...cafe, items: [{ foodId: 'user:receita-do-outro', quantityGrams: 100 }] },
        cookie,
      );

      expect(res.status).toBe(400);
    });

    it('não vê, não altera e não apaga refeição de outro usuário', async () => {
      const id = await registrar(almoco);
      const outro = await signUp(app, 'outro@macrobr.dev');

      expect((await dia(DIA, outro)).meals).toEqual([]);
      expect(
        (await request(app, 'PATCH', `/v1/refeicoes/${id}`, { status: 'planned' }, outro)).status,
      ).toBe(404);
      expect((await request(app, 'DELETE', `/v1/refeicoes/${id}`, undefined, outro)).status).toBe(
        404,
      );
      expect((await dia()).meals).toHaveLength(1);
    });
  });

  it('excluir a conta apaga as refeições', async () => {
    await registrar(almoco);

    expect((await request(app, 'DELETE', '/v1/conta', undefined, cookie)).status).toBe(204);
    expect(await db.$count(meals)).toBe(0);
    expect(await db.$count(foods)).toBe(593);
  });
});
