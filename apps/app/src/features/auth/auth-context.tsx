import type { Login, Signup } from '@macro-br/contracts';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import * as authApi from './auth-api';
import type { User } from './auth-api';

type AuthState =
  | { status: 'loading'; user: null }
  | { status: 'signedOut'; user: null }
  | { status: 'signedIn'; user: User };

interface AuthContextValue {
  state: AuthState;
  signIn: (login: Login) => Promise<void>;
  signUp: (signup: Signup) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Guarda quem está logado. Ao abrir o app, pergunta à API se o cookie de sessão ainda vale. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading', user: null });

  useEffect(() => {
    authApi
      .fetchCurrentUser()
      .then((user) =>
        setState(user ? { status: 'signedIn', user } : { status: 'signedOut', user: null }),
      )
      /* Sem servidor, mostra a tela de entrar; o erro aparece ao tentar entrar. */
      .catch(() => setState({ status: 'signedOut', user: null }));
  }, []);

  const signIn = useCallback(async (login: Login) => {
    const user = await authApi.signIn(login);
    setState({ status: 'signedIn', user });
  }, []);

  const signUp = useCallback(async (signup: Signup) => {
    const user = await authApi.signUp(signup);
    setState({ status: 'signedIn', user });
  }, []);

  const signOut = useCallback(async () => {
    await authApi.signOut();
    setState({ status: 'signedOut', user: null });
  }, []);

  const value = useMemo(
    () => ({ state, signIn, signUp, signOut }),
    [state, signIn, signUp, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth precisa estar dentro do AuthProvider');
  return value;
}
