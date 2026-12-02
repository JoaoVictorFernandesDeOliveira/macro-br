import type { Login, Signup } from '@macro-br/contracts';
import { ApiError, apiFetch } from '@/lib/api';

export interface User {
  id: string;
  email: string;
  name: string;
  theme: 'system' | 'light' | 'dark';
}

/** Usuário logado, ou null se não houver sessão. */
export async function fetchCurrentUser(fetcher?: typeof fetch): Promise<User | null> {
  try {
    return await apiFetch<User>('/v1/eu', {}, fetcher);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

/** Login pelo Better Auth. O cookie de sessão volta na resposta. */
export async function signIn(login: Login, fetcher?: typeof fetch): Promise<User> {
  await apiFetch(
    '/api/auth/sign-in/email',
    { method: 'POST', body: JSON.stringify(login) },
    fetcher,
  );
  const user = await fetchCurrentUser(fetcher);
  if (!user) throw new ApiError(401, 'nao_autenticado', 'Sessão não criada');
  return user;
}

/** Cadastro com os consentimentos. A API já faz o login. */
export async function signUp(signup: Signup, fetcher?: typeof fetch): Promise<User> {
  await apiFetch('/v1/cadastro', { method: 'POST', body: JSON.stringify(signup) }, fetcher);
  const user = await fetchCurrentUser(fetcher);
  if (!user) throw new ApiError(401, 'nao_autenticado', 'Sessão não criada');
  return user;
}

export async function signOut(fetcher?: typeof fetch): Promise<void> {
  await apiFetch('/api/auth/sign-out', { method: 'POST', body: '{}' }, fetcher);
}
