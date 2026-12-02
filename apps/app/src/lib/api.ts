/**
 * Cliente da API do MacroBR.
 *
 * O endereço vem de EXPO_PUBLIC_API_URL (ex.: no deploy). Sem ele, usa a API local
 * que o `pnpm dev` sobe em http://localhost:8787.
 * `credentials: 'include'` faz o navegador mandar o cookie de sessão do login.
 */
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8787';

/** Erro da API com o status HTTP e o código que ela devolve (ex.: "dados_invalidos"). */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
  fetcher: typeof fetch = fetch,
): Promise<T> {
  const res = await fetcher(`${API_URL}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      ...(init.body ? { 'content-type': 'application/json' } : {}),
      ...init.headers,
    },
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as {
      error?: string;
      code?: string;
      message?: string;
      issues?: { path: string; message: string }[];
    };
    /* A API do MacroBR manda "error"; o Better Auth (login) manda "code". */
    throw new ApiError(
      res.status,
      body.error ?? body.code ?? 'erro',
      body.issues?.[0]?.message ?? body.message ?? `Erro ${res.status}`,
    );
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** Confere se a API está no ar. */
export function checkHealth(fetcher: typeof fetch = fetch) {
  return apiFetch<{ status: 'ok' }>('/v1/saude', {}, fetcher);
}
