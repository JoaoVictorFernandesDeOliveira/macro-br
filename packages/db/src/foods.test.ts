import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { normalizeForSearch, searchFoods, seedTacoFoods, tacoFoodRows } from './foods.js';
import { foods, users } from './schema/index.js';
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

describe('dados da TACO', () => {
  const rows = tacoFoodRows();

  it('tem os 593 alimentos da 4ª edição (os 4 em reavaliação ficam de fora)', () => {
    expect(rows).toHaveLength(593);
    expect(new Set(rows.map((r) => r.id)).size).toBe(593);
  });

  it.each([
    ['taco:1', 'Arroz, integral, cozido', 124, 2.6],
    ['taco:3', 'Arroz, tipo 1, cozido', 128, 2.5],
    ['taco:53', 'Pão, trigo, francês', 300, 8.0],
    ['taco:561', 'Feijão, carioca, cozido', 76, 4.8],
    ['taco:48', 'Pão, aveia, forma', 343, 12.4],
  ])('%s %s = %s kcal e %s g de proteína (conferido no PDF oficial)', (id, name, kcal, protein) => {
    expect(rows.find((r) => r.id === id)).toMatchObject({
      name,
      kcalPer100g: kcal,
      proteinPer100g: protein,
    });
  });

  it('óleo tem proteína 0 ("NA" na tabela) e o nome não tem nota de rodapé', () => {
    expect(rows.find((r) => r.id === 'taco:268')).toMatchObject({
      name: 'Óleo, de canola',
      proteinPer100g: 0,
    });
    expect(rows.find((r) => r.id === 'taco:472')?.name).toBe('Cana, aguardente');
  });

  it('todo alimento tem categoria e valores não negativos', () => {
    for (const r of rows) {
      expect(r.category, r.name).toBeTruthy();
      expect(r.kcalPer100g, r.name).toBeGreaterThanOrEqual(0);
      expect(r.proteinPer100g, r.name).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('normalizeForSearch', () => {
  it('tira acentos, pontuação e maiúsculas', () => {
    expect(normalizeForSearch('Pão, trigo, FRANCÊS')).toBe('pao trigo frances');
    expect(normalizeForSearch('  Chá,  preto, infusão 5%  ')).toBe('cha preto infusao 5%');
  });
});

describe('seedTacoFoods', () => {
  it('importa todos os alimentos', async () => {
    expect(await seedTacoFoods(db)).toBe(593);
    expect(await db.$count(foods)).toBe(593);
  });

  it('pode rodar de novo sem duplicar e atualiza valores alterados', async () => {
    await seedTacoFoods(db);
    await db.update(foods).set({ kcalPer100g: 1 }).where(eq(foods.id, 'taco:53'));

    await seedTacoFoods(db);

    expect(await db.$count(foods)).toBe(593);
    const [pao] = await db.select().from(foods).where(eq(foods.id, 'taco:53'));
    expect(pao?.kcalPer100g).toBe(300);
  });
});

describe('searchFoods', () => {
  beforeEach(async () => {
    await seedTacoFoods(db);
  });

  it('acha sem acento e sem maiúscula', async () => {
    const result = await searchFoods(db, 'pao frances');

    expect(result.map((f) => f.name)).toContain('Pão, trigo, francês');
  });

  it('exige todas as palavras, em qualquer ordem', async () => {
    const result = await searchFoods(db, 'grelhado frango');

    expect(result.length).toBeGreaterThan(0);
    for (const f of result) {
      expect(normalizeForSearch(f.name)).toContain('frango');
      expect(normalizeForSearch(f.name)).toContain('grelhad');
    }
  });

  it('devolve kcal, proteína, categoria e fonte', async () => {
    const [arroz] = await searchFoods(db, 'arroz integral cozido');

    expect(arroz).toEqual({
      id: 'taco:1',
      source: 'taco',
      name: 'Arroz, integral, cozido',
      category: 'Cereais e derivados',
      kcalPer100g: 124,
      proteinPer100g: 2.6,
    });
  });

  it('respeita o limite (máximo 50)', async () => {
    expect(await searchFoods(db, 'a', { limit: 5 })).toHaveLength(5);
    expect(await searchFoods(db, 'a', { limit: 500 })).toHaveLength(50);
  });

  it('busca vazia ou sem resultado volta lista vazia', async () => {
    expect(await searchFoods(db, '   ')).toEqual([]);
    expect(await searchFoods(db, 'xyzabc')).toEqual([]);
  });

  it('% e _ digitados são texto, não curinga', async () => {
    const comPorcento = await searchFoods(db, '%');
    expect(comPorcento).toHaveLength(8);
    for (const f of comPorcento) expect(f.name).toContain('%');
    expect(await searchFoods(db, '_')).toEqual([]);
  });

  it('alimento próprio aparece só para o dono', async () => {
    const [dono] = await db.insert(users).values({ email: 'dono@macrobr.dev' }).returning();
    const [outro] = await db.insert(users).values({ email: 'outro@macrobr.dev' }).returning();
    if (!dono || !outro) throw new Error('usuários não criados');
    await db.insert(foods).values({
      id: 'user:bolo-da-vo',
      source: 'user',
      ownerUserId: dono.id,
      name: 'Bolo da vó',
      searchName: normalizeForSearch('Bolo da vó'),
      kcalPer100g: 350,
      proteinPer100g: 5,
    });

    expect(await searchFoods(db, 'bolo da vo', { userId: dono.id })).toHaveLength(1);
    expect(await searchFoods(db, 'bolo da vo', { userId: outro.id })).toEqual([]);
    expect(await searchFoods(db, 'bolo da vo')).toEqual([]);
  });
});
