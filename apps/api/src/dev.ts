/**
 * Roda a API no computador, para desenvolver o app: `pnpm dev` na raiz.
 *
 * - Banco: PGlite gravado em apps/api/.data (os dados ficam entre uma execução e outra).
 *   Para zerar, apague a pasta .data.
 * - A base TACO é carregada a cada início (pode repetir, não duplica).
 * - O app Expo no navegador (http://localhost:8081) pode chamar a API com cookie.
 *
 * Em produção a API roda no Cloudflare Workers com o Neon (ver ADR 0005 e 0006).
 */
import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { seedTacoFoods } from '@macro-br/db';
import { createLocalDb } from '@macro-br/db/local';
import { createApp } from './app.js';
import { createAuth } from './auth.js';

const port = Number(process.env.API_PORT ?? 8787);
const baseURL = `http://localhost:${port}`;
const appOrigins = (process.env.APP_ORIGINS ?? 'http://localhost:8081').split(',');

/* Segredo só para desenvolvimento. Em produção vem de variável de ambiente (secret do Workers). */
const secret =
  process.env.BETTER_AUTH_SECRET ?? 'segredo-local-de-desenvolvimento-nao-usar-em-producao';

const { db } = await createLocalDb(fileURLToPath(new URL('../.data/pglite', import.meta.url)));
const foods = await seedTacoFoods(db);

const auth = createAuth({ db, secret, baseURL, trustedOrigins: [baseURL, ...appOrigins] });
const app = createApp({ db, auth, allowedOrigins: appOrigins });

serve({ fetch: app.fetch, port }, () => {
  console.log(`API do MacroBR em ${baseURL} (${foods} alimentos da TACO carregados)`);
  console.log(`Documentação: ${baseURL}/v1/openapi.json`);
});
