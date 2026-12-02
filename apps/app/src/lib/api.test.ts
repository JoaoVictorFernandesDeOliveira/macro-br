import { describe, expect, it, vi } from 'vitest';
import { API_URL, ApiError, apiFetch, checkHealth } from './api';

function fakeFetch(status: number, body?: unknown) {
  return vi.fn(async () =>
    body === undefined
      ? new Response(null, { status })
      : new Response(JSON.stringify(body), {
          status,
          headers: { 'content-type': 'application/json' },
        }),
  );
}

describe('apiFetch', () => {
  it('chama a API local por padrão, mandando o cookie de sessão', async () => {
    const fetcher = fakeFetch(200, { status: 'ok' });

    expect(await checkHealth(fetcher)).toEqual({ status: 'ok' });
    expect(API_URL).toBe('http://localhost:8787');
    expect(fetcher).toHaveBeenCalledWith(
      'http://localhost:8787/v1/saude',
      expect.objectContaining({ credentials: 'include' }),
    );
  });

  it('manda JSON quando tem corpo', async () => {
    const fetcher = fakeFetch(201, { id: '1' });

    await apiFetch('/v1/registros/agua', { method: 'POST', body: '{}' }, fetcher);

    expect(fetcher).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ headers: { 'content-type': 'application/json' } }),
    );
  });

  it('204 volta sem corpo', async () => {
    expect(await apiFetch('/v1/conta', { method: 'DELETE' }, fakeFetch(204))).toBeUndefined();
  });

  it('erro da API vira ApiError com status e código', async () => {
    const fetcher = fakeFetch(400, { error: 'dados_invalidos', message: 'Peso inválido' });

    const erro = await apiFetch('/v1/avaliacao', {}, fetcher).catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ApiError);
    expect(erro).toMatchObject({ status: 400, code: 'dados_invalidos', message: 'Peso inválido' });
  });
});
