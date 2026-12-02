import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

/** Testes da lógica do app (sem telas). O "@/" aponta para src/, como no tsconfig. */
export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: { include: ['src/**/*.test.ts'] },
});
