import { describe, expect, it, vi } from 'vitest';
import { fetchCurrentUser, signIn, signOut } from './auth-api';

const user = { id: '1', email: 'joao@macrobr.dev', name: 'João', theme: 'system' };

/** fetch falso: responde conforme o caminho chamado. */
function fakeFetch(routes: Record<string, { status: number; body?: unknown }>) {
  return vi.fn(async (url: string | URL | Request) => {
    const path = new URL(String(url)).pathname;
    const route = routes[path] ?? { status: 404, body: { error: 'nao_encontrado' } };
    return new Response(route.body === undefined ? null : JSON.stringify(route.body), {
      status: route.status,
      headers: { 'content-type': 'application/json' },
    });
  });
}

describe('sessão', () => {
  it('sem sessão, o usuário atual é null (e não um erro)', async () => {
    const fetcher = fakeFetch({ '/v1/eu': { status: 401, body: { error: 'nao_autenticado' } } });

    expect(await fetchCurrentUser(fetcher)).toBeNull();
  });

  it('erro do servidor não é confundido com "sem sessão"', async () => {
    const fetcher = fakeFetch({ '/v1/eu': { status: 500, body: {} } });

    await expect(fetchCurrentUser(fetcher)).rejects.toMatchObject({ status: 500 });
  });

  it('login chama o Better Auth e depois busca o usuário', async () => {
    const fetcher = fakeFetch({
      '/api/auth/sign-in/email': { status: 200, body: { token: 'x' } },
      '/v1/eu': { status: 200, body: user },
    });

    expect(await signIn({ email: user.email, password: 'senha-forte-123' }, fetcher)).toEqual(user);
    expect(fetcher.mock.calls[0]?.[0]).toBe('http://localhost:8787/api/auth/sign-in/email');
  });

  it('senha errada vira erro com o código do Better Auth', async () => {
    const fetcher = fakeFetch({
      '/api/auth/sign-in/email': {
        status: 401,
        body: { code: 'INVALID_EMAIL_OR_PASSWORD', message: 'Invalid email or password' },
      },
    });

    await expect(signIn({ email: user.email, password: 'errada' }, fetcher)).rejects.toMatchObject({
      status: 401,
      code: 'INVALID_EMAIL_OR_PASSWORD',
    });
  });

  it('logout chama o Better Auth', async () => {
    const fetcher = fakeFetch({ '/api/auth/sign-out': { status: 200, body: { success: true } } });

    await signOut(fetcher);

    expect(fetcher).toHaveBeenCalledWith(
      'http://localhost:8787/api/auth/sign-out',
      expect.objectContaining({ method: 'POST', credentials: 'include' }),
    );
  });
});
