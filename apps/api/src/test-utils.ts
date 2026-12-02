import { CURRENT_TERMS_VERSION } from '@macro-br/contracts';
import { createTestDb, type TestDb } from '@macro-br/db/testing';
import { createApp, type App } from './app.js';
import { createAuth } from './auth.js';

export const BASE = 'http://localhost:8787';

/** Cria a API com um banco PGlite novo, para um teste. */
export async function createTestApp(): Promise<{
  app: App;
  db: TestDb;
  close: () => Promise<void>;
}> {
  const { db, client } = await createTestDb();
  const auth = createAuth({
    db,
    secret: 'segredo-de-teste-com-pelo-menos-32-caracteres',
    baseURL: BASE,
    trustedOrigins: [BASE],
  });
  return { app: createApp({ db, auth }), db, close: () => client.close() };
}

/** Faz uma requisição JSON à API, com o cookie de sessão se houver. */
export function request(app: App, method: string, path: string, body?: unknown, cookie?: string) {
  return app.request(`${BASE}${path}`, {
    method,
    headers: {
      origin: BASE,
      ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
      ...(cookie ? { cookie } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

/** Cria uma conta com consentimento e devolve o cookie de sessão. */
export async function signUp(app: App, email = 'exemplo@macrobr.dev'): Promise<string> {
  const res = await request(app, 'POST', '/v1/cadastro', {
    name: 'Exemplo',
    email,
    password: 'senha-forte-123',
    consent: { termsVersion: CURRENT_TERMS_VERSION, acceptedTerms: true, acceptedHealthData: true },
  });
  if (res.status !== 201) throw new Error(`cadastro falhou: ${res.status}`);
  return res.headers
    .getSetCookie()
    .map((c) => c.split(';')[0])
    .join('; ');
}
