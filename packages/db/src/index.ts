export * as schema from './schema/index.js';
export * from './schema/index.js';
export { deleteUserAccount } from './account.js';
export {
  EXPORT_EXCLUDED_TABLES,
  EXPORT_FORMAT_VERSION,
  EXPORTED_TABLES,
  exportUserData,
  type UserDataExport,
} from './export.js';
export {
  normalizeForSearch,
  searchFoods,
  seedTacoFoods,
  TACO_CITATION,
  tacoFoodId,
  tacoFoodRows,
  type FoodSearchOptions,
} from './foods.js';

import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import type * as schemaTypes from './schema/index.js';

/** Qualquer conexão Drizzle com o schema do MacroBR (PGlite nos testes, Neon em produção). */
export type Database = PgDatabase<PgQueryResultHKT, typeof schemaTypes>;
