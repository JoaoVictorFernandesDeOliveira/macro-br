import { sql } from 'drizzle-orm';
import { boolean, check, index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { themeEnum } from './enums.js';

/**
 * Usuários. As colunas name, email_verified, image e updated_at são as que o
 * Better Auth exige. A senha não fica aqui: o hash fica em accounts.password.
 */
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull().default(''),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  theme: themeEnum('theme').notNull().default('system'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Consentimentos (LGPD). Cada aceite vira uma linha, com a versão dos termos.
 * Revogar = preencher revoked_at; novos termos = nova linha.
 */
export const consents = pgTable(
  'consents',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    termsVersion: text('terms_version').notNull(),
    acceptedTerms: boolean('accepted_terms').notNull(),
    acceptedHealthData: boolean('accepted_health_data').notNull(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }).notNull().defaultNow(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
  },
  (t) => [
    index('consents_user_idx').on(t.userId),
    check('consents_both_accepted', sql`${t.acceptedTerms} and ${t.acceptedHealthData}`),
  ],
);
