import { eq } from 'drizzle-orm';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import type * as schema from './schema/index.js';
import { meals, users } from './schema/index.js';

type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

/**
 * Excluir conta (LGPD): apaga o usuário e todos os dados dele, de verdade.
 *
 * As refeições são apagadas antes do usuário porque um alimento usado em refeições
 * não pode ser apagado (proteção da base). Sem essa ordem, os alimentos próprios
 * do usuário que aparecem nas refeições dele travariam a exclusão.
 * Tudo numa transação: ou apaga tudo, ou não apaga nada.
 */
export async function deleteUserAccount(db: Db, userId: string): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.delete(meals).where(eq(meals.userId, userId));
    await tx.delete(users).where(eq(users.id, userId));
  });
}
