import { foods, normalizeForSearch, seedTacoFoods, TACO_CITATION, users } from '@macro-br/db';
import type { TestDb } from '@macro-br/db/testing';
import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { App } from '../app.js';
import { createTestApp, request, signUp } from '../test-utils.js';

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

type Food = { id: string; name: string; kcalPer100g: number; citation: string | null };

/** Cria um alimento próprio para o usuário dono do e-mail. */
async function createUserFood(email: string, id: string, name: string) {
  const [owner] = await db.select().from(users).where(eq(users.email, email));
  if (!owner) throw new Error('usuário não encontrado');
  await db.insert(foods).values({
    id,
    source: 'user',
    ownerUserId: owner.id,
    name,
    searchName: normalizeForSearch(name),
    kcalPer100g: 350,
    proteinPer100g: 5,
  });
}

describe('GET /v1/alimentos', () => {
  it('pede login', async () => {
    const res = await request(app, 'GET', '/v1/alimentos?busca=arroz');
    expect(res.status).toBe(401);
  });

  it('acha o pão francês digitando sem acento, com a fonte TACO', async () => {
    const res = await request(app, 'GET', '/v1/alimentos?busca=pao%20frances', undefined, cookie);
    expect(res.status).toBe(200);
    const body = (await res.json()) as Food[];

    expect(body).toContainEqual({
      id: 'taco:53',
      source: 'taco',
      name: 'Pão, trigo, francês',
      category: 'Cereais e derivados',
      kcalPer100g: 300,
      proteinPer100g: 8,
      citation: TACO_CITATION,
    });
  });

  it('respeita o limite', async () => {
    const res = await request(app, 'GET', '/v1/alimentos?busca=arroz&limite=2', undefined, cookie);
    expect((await res.json()) as Food[]).toHaveLength(2);
  });

  it.each([
    ['sem busca', '/v1/alimentos'],
    ['busca de 1 letra', '/v1/alimentos?busca=a'],
    ['limite acima de 50', '/v1/alimentos?busca=arroz&limite=51'],
    ['limite que não é número', '/v1/alimentos?busca=arroz&limite=dez'],
  ])('recusa %s', async (_, path) => {
    const res = await request(app, 'GET', path, undefined, cookie);
    expect(res.status).toBe(400);
  });

  it('mostra o alimento próprio só para o dono', async () => {
    const outro = await signUp(app, 'outro@macrobr.dev');
    await createUserFood('exemplo@macrobr.dev', 'user:bolo-da-vo', 'Bolo da vó');

    const doDono = await request(app, 'GET', '/v1/alimentos?busca=bolo%20vo', undefined, cookie);
    const doOutro = await request(app, 'GET', '/v1/alimentos?busca=bolo%20vo', undefined, outro);

    expect(((await doDono.json()) as Food[]).map((f) => f.name)).toEqual(['Bolo da vó']);
    expect(await doOutro.json()).toEqual([]);
  });
});

describe('GET /v1/alimentos/{id}', () => {
  it('devolve o alimento da TACO com a fonte', async () => {
    const res = await request(app, 'GET', '/v1/alimentos/taco:561', undefined, cookie);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      name: 'Feijão, carioca, cozido',
      kcalPer100g: 76,
      proteinPer100g: 4.8,
      citation: TACO_CITATION,
    });
  });

  it('404 para id que não existe', async () => {
    const res = await request(app, 'GET', '/v1/alimentos/taco:9999', undefined, cookie);
    expect(res.status).toBe(404);
  });

  it('404 para alimento próprio de outra pessoa', async () => {
    await signUp(app, 'outro@macrobr.dev');
    await createUserFood('outro@macrobr.dev', 'user:segredo', 'Receita secreta');

    const res = await request(app, 'GET', '/v1/alimentos/user:segredo', undefined, cookie);
    expect(res.status).toBe(404);
  });

  it('alimento próprio tem citation nula', async () => {
    await createUserFood('exemplo@macrobr.dev', 'user:bolo', 'Bolo');
    const res = await request(app, 'GET', '/v1/alimentos/user:bolo', undefined, cookie);
    expect(await res.json()).toMatchObject({ name: 'Bolo', citation: null });
  });
});
