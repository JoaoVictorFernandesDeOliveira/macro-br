import { and, asc, eq, ilike, isNull, or, sql, type SQL } from 'drizzle-orm';
import tacoData from '../data/taco-4ed-2011.json' with { type: 'json' };
import type { Database } from './index.js';
import { foods } from './schema/index.js';

/** Citação da TACO, para mostrar no app junto dos valores. */
export const TACO_CITATION =
  'Tabela Brasileira de Composição de Alimentos (TACO), 4ª edição revisada e ampliada. NEPA/UNICAMP, 2011.';

interface TacoFood {
  numero: number;
  nome: string;
  categoria: string | null;
  kcalPor100g: number;
  proteinaPor100g: number;
}

/** Id de um alimento da TACO no banco (ex.: "taco:53" = Pão, trigo, francês). */
export function tacoFoodId(numero: number): string {
  return `taco:${numero}`;
}

/** Minúsculas, sem acentos e com espaços simples: o formato usado na busca. */
export function normalizeForSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}%]+/gu, ' ')
    .trim();
}

/** Os alimentos da TACO prontos para inserir no banco. */
export function tacoFoodRows() {
  return (tacoData.alimentos as TacoFood[]).map((a) => ({
    id: tacoFoodId(a.numero),
    source: 'taco' as const,
    name: a.nome,
    searchName: normalizeForSearch(a.nome),
    category: a.categoria,
    kcalPer100g: a.kcalPor100g,
    proteinPer100g: a.proteinaPor100g,
  }));
}

/**
 * Importa (ou atualiza) a TACO no banco. Pode rodar quantas vezes quiser:
 * alimentos que já existem são atualizados, e nenhum fica repetido.
 */
export async function seedTacoFoods(db: Database): Promise<number> {
  const rows = tacoFoodRows();
  const BATCH = 200;
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH);
    await db
      .insert(foods)
      .values(batch)
      .onConflictDoUpdate({
        target: foods.id,
        set: {
          name: sqlExcluded('name'),
          searchName: sqlExcluded('search_name'),
          category: sqlExcluded('category'),
          kcalPer100g: sqlExcluded('kcal_per_100g'),
          proteinPer100g: sqlExcluded('protein_per_100g'),
        },
      });
  }
  return rows.length;
}

/** Valor que viria no INSERT, usado para atualizar quando o alimento já existe. */
function sqlExcluded(column: string) {
  return sql.raw(`excluded.${column}`);
}

export interface FoodSearchOptions {
  /** Inclui os alimentos cadastrados por este usuário, além das bases públicas. */
  userId?: string;
  limit?: number;
}

/**
 * Busca alimentos pelo nome. Ignora acentos e maiúsculas, e cada palavra precisa
 * aparecer no nome ("frango grelhado" acha "Frango, peito, sem pele, grelhado").
 * Mostra as bases públicas e, se houver userId, os alimentos daquele usuário.
 */
export async function searchFoods(db: Database, query: string, options: FoodSearchOptions = {}) {
  const words = normalizeForSearch(query).split(' ').filter(Boolean);
  if (words.length === 0) return [];

  const visible: SQL | undefined = options.userId
    ? or(isNull(foods.ownerUserId), eq(foods.ownerUserId, options.userId))
    : isNull(foods.ownerUserId);
  const matches = words.map((w) => ilike(foods.searchName, `%${escapeLike(w)}%`));

  return db
    .select({
      id: foods.id,
      source: foods.source,
      name: foods.name,
      category: foods.category,
      kcalPer100g: foods.kcalPer100g,
      proteinPer100g: foods.proteinPer100g,
    })
    .from(foods)
    .where(and(visible, ...matches))
    .orderBy(asc(foods.name))
    .limit(Math.min(options.limit ?? 20, 50));
}

/** Escapa % e _ para a busca tratar o texto digitado como texto, e não como curinga. */
function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (c) => `\\${c}`);
}
