import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import * as schema from './schema/index.js';

const migrationsFolder = fileURLToPath(new URL('../migrations', import.meta.url));

/**
 * PostgreSQL local (PGlite) gravado numa pasta, para rodar a API no computador.
 * Os dados ficam entre uma execução e outra; apagar a pasta zera o banco.
 * Em produção o banco é o Neon (ver ADR 0006).
 */
export async function createLocalDb(dataDir: string) {
  mkdirSync(dataDir, { recursive: true });
  const client = new PGlite(dataDir);
  const db = drizzle({ client, schema });
  await migrate(db, { migrationsFolder });
  return { db, client };
}
