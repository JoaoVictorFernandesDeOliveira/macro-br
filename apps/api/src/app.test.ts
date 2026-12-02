import { CURRENT_TERMS_VERSION } from '@macro-br/contracts';
import { accounts, consents, users } from '@macro-br/db';
import { createTestDb, type TestDb } from '@macro-br/db/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp, type App } from './app.js';
import { createAuth } from './auth.js';

const BASE = 'http://localhost:8787';

let db: TestDb;
let app: App;
let close: () => Promise<void>;

beforeEach(async () => {
  const test = await createTestDb();
  db = test.db;
  close = () => test.client.close();
  const auth = createAuth({
    db,
    secret: 'segredo-de-teste-com-pelo-menos-32-caracteres',
    baseURL: BASE,
    trustedOrigins: [BASE],
  });
  app = createApp({ db, auth });
});

afterEach(async () => {
  await close();
});

const consentimento = {
  termsVersion: CURRENT_TERMS_VERSION,
  acceptedTerms: true,
  acceptedHealthData: true,
};
const cadastroValido = {
  name: 'Exemplo',
  email: 'exemplo@macrobr.dev',
  password: 'senha-forte-123',
  consent: consentimento,
};

function post(path: string, body: unknown, cookie?: string) {
  return app.request(`${BASE}${path}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: BASE,
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify(body),
  });
}

function get(path: string, cookie?: string) {
  return app.request(`${BASE}${path}`, {
    headers: cookie ? { cookie, origin: BASE } : { origin: BASE },
  });
}

/** Junta os cookies de uma resposta no formato do cabeçalho Cookie. */
function cookieFrom(res: Response): string {
  return res.headers
    .getSetCookie()
    .map((c) => c.split(';')[0])
    .join('; ');
}

describe('POST /v1/cadastro', () => {
  it('cria a conta, guarda os consentimentos e já faz o login', async () => {
    const res = await post('/v1/cadastro', cadastroValido);

    expect(res.status).toBe(201);
    const body = (await res.json()) as { user: { id: string; email: string } };
    expect(body.user.email).toBe('exemplo@macrobr.dev');
    expect(cookieFrom(res)).toContain('session_token');

    const [consent] = await db.select().from(consents);
    expect(consent).toMatchObject({ userId: body.user.id, termsVersion: CURRENT_TERMS_VERSION });
  });

  it('guarda só o hash da senha, nunca a senha', async () => {
    await post('/v1/cadastro', cadastroValido);

    const [account] = await db.select().from(accounts);
    expect(account?.providerId).toBe('credential');
    expect(account?.password).toBeTruthy();
    expect(account?.password).not.toContain('senha-forte-123');
  });

  it('rejeita aceite de uma versão antiga dos termos', async () => {
    const res = await post('/v1/cadastro', {
      ...cadastroValido,
      consent: { ...consentimento, termsVersion: '2020-01-01' },
    });

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      error: 'termos_desatualizados',
      currentTermsVersion: CURRENT_TERMS_VERSION,
    });
  });

  it('rejeita cadastro sem autorizar os dados de saúde', async () => {
    const res = await post('/v1/cadastro', {
      ...cadastroValido,
      consent: { ...consentimento, acceptedHealthData: false },
    });

    expect(res.status).toBe(400);
    const body = (await res.json()) as { issues: { message: string }[] };
    expect(body.issues[0]?.message).toBe(
      'É preciso autorizar o uso dos dados de saúde para calcular as metas',
    );
    expect(await db.select().from(users)).toEqual([]);
  });

  it('rejeita senha curta e e-mail inválido', async () => {
    expect((await post('/v1/cadastro', { ...cadastroValido, password: '123' })).status).toBe(400);
    expect((await post('/v1/cadastro', { ...cadastroValido, email: 'nao-e-email' })).status).toBe(
      400,
    );
  });

  it('não deixa cadastrar o mesmo e-mail duas vezes', async () => {
    await post('/v1/cadastro', cadastroValido);
    const res = await post('/v1/cadastro', cadastroValido);

    expect(res.status).toBe(409);
    expect(await db.select().from(users)).toHaveLength(1);
  });

  it('o cadastro direto do Better Auth (sem consentimento) fica bloqueado', async () => {
    const res = await post('/api/auth/sign-up/email', {
      name: 'Sem consentimento',
      email: 'burlar@macrobr.dev',
      password: 'senha-forte-123',
    });

    expect(res.status).toBe(404);
    expect(await db.select().from(users)).toEqual([]);
  });
});

describe('login e sessão', () => {
  it('login com e-mail e senha dá acesso a GET /v1/eu', async () => {
    await post('/v1/cadastro', cadastroValido);

    const login = await post('/api/auth/sign-in/email', {
      email: 'exemplo@macrobr.dev',
      password: 'senha-forte-123',
    });
    expect(login.status).toBe(200);

    const me = await get('/v1/eu', cookieFrom(login));
    expect(me.status).toBe(200);
    expect(await me.json()).toMatchObject({
      email: 'exemplo@macrobr.dev',
      name: 'Exemplo',
      theme: 'system',
    });
  });

  it('senha errada não faz login', async () => {
    await post('/v1/cadastro', cadastroValido);

    const login = await post('/api/auth/sign-in/email', {
      email: 'exemplo@macrobr.dev',
      password: 'senha-errada-999',
    });

    expect(login.status).toBe(401);
  });

  it('sem login, GET /v1/eu responde 401', async () => {
    expect((await get('/v1/eu')).status).toBe(401);
  });

  it('depois do logout a sessão não vale mais', async () => {
    const cadastro = await post('/v1/cadastro', cadastroValido);
    const cookie = cookieFrom(cadastro);

    const logout = await post('/api/auth/sign-out', {}, cookie);
    expect(logout.status).toBe(200);

    expect((await get('/v1/eu', cookie)).status).toBe(401);
  });
});

describe('DELETE /v1/conta (LGPD)', () => {
  it('apaga a conta, os consentimentos e encerra a sessão', async () => {
    const cadastro = await post('/v1/cadastro', cadastroValido);
    const cookie = cookieFrom(cadastro);

    const res = await app.request(`${BASE}/v1/conta`, {
      method: 'DELETE',
      headers: { cookie, origin: BASE },
    });

    expect(res.status).toBe(204);
    expect(await db.select().from(users)).toEqual([]);
    expect(await db.select().from(consents)).toEqual([]);
    expect(await db.select().from(accounts)).toEqual([]);
    expect((await get('/v1/eu', cookie)).status).toBe(401);
  });

  it('sem login responde 401', async () => {
    const res = await app.request(`${BASE}/v1/conta`, { method: 'DELETE' });

    expect(res.status).toBe(401);
  });
});

describe('documentação', () => {
  it('publica o OpenAPI com as rotas da API', async () => {
    const res = await get('/v1/openapi.json');
    const doc = (await res.json()) as { paths: Record<string, unknown> };

    expect(Object.keys(doc.paths).sort()).toEqual([
      '/v1/alimentos',
      '/v1/alimentos/{id}',
      '/v1/avaliacao',
      '/v1/avaliacao/atual',
      '/v1/cadastro',
      '/v1/conta',
      '/v1/conta/exportar',
      '/v1/eu',
      '/v1/metas-profissional',
      '/v1/refeicoes',
      '/v1/refeicoes/{id}',
      '/v1/registros',
      '/v1/registros/agua',
      '/v1/registros/medidas',
      '/v1/registros/peso',
      '/v1/registros/treinos',
      '/v1/registros/{tipo}/{id}',
      '/v1/resumo/dia',
      '/v1/resumo/semana',
      '/v1/saude',
    ]);
  });
});

describe('saúde e CORS', () => {
  it('GET /v1/saude responde sem login', async () => {
    const res = await get('/v1/saude');

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok' });
  });

  it('libera o app configurado a chamar a API com cookie, e mais ninguém', async () => {
    const auth = createAuth({
      db,
      secret: 'segredo-de-teste-com-pelo-menos-32-caracteres',
      baseURL: BASE,
      trustedOrigins: [BASE, 'http://localhost:8081'],
    });
    const comCors = createApp({ db, auth, allowedOrigins: ['http://localhost:8081'] });
    const preflight = (origin: string) =>
      comCors.request(`${BASE}/v1/eu`, {
        method: 'OPTIONS',
        headers: { origin, 'access-control-request-method': 'GET' },
      });

    const liberado = await preflight('http://localhost:8081');
    expect(liberado.headers.get('access-control-allow-origin')).toBe('http://localhost:8081');
    expect(liberado.headers.get('access-control-allow-credentials')).toBe('true');

    const outro = await preflight('https://site-qualquer.com');
    expect(outro.headers.get('access-control-allow-origin')).toBeNull();
  });
});
