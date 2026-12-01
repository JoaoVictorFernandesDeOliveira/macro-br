import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import * as schema from './schema/index.js';

const migrationsFolder = fileURLToPath(new URL('../migrations', import.meta.url));

/**
 * Cria um PostgreSQL em memória (PGlite) com todas as migrations aplicadas.
 * Usado nos testes: não precisa instalar Postgres nem criar conta em nenhum serviço.
 */
export async function createTestDb() {
  const client = new PGlite();
  const db = drizzle({ client, schema });
  await migrate(db, { migrationsFolder });
  return { db, client };
}

export type TestDb = Awaited<ReturnType<typeof createTestDb>>['db'];
