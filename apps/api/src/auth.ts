import type { Database } from '@macro-br/db';
import { accounts, sessions, users, verifications } from '@macro-br/db';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';

export interface AuthConfig {
  db: Database;
  /** Segredo usado para assinar as sessões. Nunca vai para o Git (variável de ambiente). */
  secret: string;
  /** Endereço público da API, ex.: https://api.macrobr.dev */
  baseURL: string;
  /** Endereços do app que podem chamar a API (web e Expo). */
  trustedOrigins: string[];
}

/** Tamanho mínimo da senha. */
export const MIN_PASSWORD_LENGTH = 8;

/**
 * Autenticação com Better Auth (ver ADR 0007).
 * Login por e-mail e senha; a senha é guardada só como hash, na tabela accounts.
 */
export function createAuth(config: AuthConfig) {
  return betterAuth({
    secret: config.secret,
    baseURL: config.baseURL,
    basePath: '/api/auth',
    trustedOrigins: config.trustedOrigins,
    database: drizzleAdapter(config.db, {
      provider: 'pg',
      schema: { user: users, session: sessions, account: accounts, verification: verifications },
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: MIN_PASSWORD_LENGTH,
    },
    /*
     * O cadastro direto do Better Auth fica desligado: todo cadastro passa por
     * POST /v1/cadastro, que exige os dois consentimentos da LGPD.
     */
    disabledPaths: ['/sign-up/email'],
    advanced: {
      database: { generateId: 'uuid' },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
