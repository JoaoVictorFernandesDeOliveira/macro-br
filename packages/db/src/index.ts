export * as schema from './schema/index.js';
export * from './schema/index.js';
export { deleteUserAccount } from './account.js';

import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import type * as schemaTypes from './schema/index.js';

/** Qualquer conexão Drizzle com o schema do MacroBR (PGlite nos testes, Neon em produção). */
export type Database = PgDatabase<PgQueryResultHKT, typeof schemaTypes>;
