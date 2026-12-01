import { defineConfig } from 'drizzle-kit';

/**
 * `pnpm --filter @macro-br/db db:generate` compara o schema com as migrations
 * e cria uma nova migration SQL em ./migrations. Nunca edite o banco à mão.
 */
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/schema/index.ts',
  out: './migrations',
  strict: true,
  verbose: true,
});
