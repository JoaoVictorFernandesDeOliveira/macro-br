import type { Database } from '@macro-br/db';
import type { Auth } from './auth.js';

export interface SessionUser {
  id: string;
  email: string;
  name: string;
}

/** Variáveis disponíveis em cada requisição (c.get('db'), c.get('auth'), c.get('user')). */
export interface AppEnv {
  Variables: {
    db: Database;
    auth: Auth;
    user: SessionUser;
  };
}
