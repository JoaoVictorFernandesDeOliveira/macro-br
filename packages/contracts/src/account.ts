import { z } from 'zod';
import { consentSchema } from './consent.js';

/** Versão atual dos Termos de Uso e da Política de Privacidade. Mudou o texto = nova versão. */
export const CURRENT_TERMS_VERSION = '2026-12-02';

/** Tamanho mínimo da senha (o mesmo no app e na API). */
export const MIN_PASSWORD_LENGTH = 8;

export const emailSchema = z.email('E-mail inválido').max(254, 'E-mail muito longo');

export const passwordSchema = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `A senha precisa ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres`)
  .max(128, 'A senha pode ter no máximo 128 caracteres');

/** Cadastro: nome opcional, e-mail, senha e os dois consentimentos da LGPD. */
export const signupSchema = z.strictObject({
  name: z.string().trim().max(100, 'Nome muito longo').default(''),
  email: emailSchema,
  password: passwordSchema,
  consent: consentSchema,
});
export type Signup = z.input<typeof signupSchema>;

/** Login com e-mail e senha. */
export const loginSchema = z.strictObject({
  email: emailSchema,
  password: z.string().min(1, 'Digite a senha'),
});
export type Login = z.infer<typeof loginSchema>;
