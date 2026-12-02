import { createRoute, type OpenAPIHono, z } from '@hono/zod-openapi';
import { consentSchema } from '@macro-br/contracts';
import { consents, deleteUserAccount } from '@macro-br/db';
import { MIN_PASSWORD_LENGTH } from '../auth.js';
import type { AppEnv } from '../types.js';

export const signupBodySchema = z.strictObject({
  name: z.string().trim().max(100).default(''),
  email: z.email('E-mail inválido'),
  password: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `A senha precisa ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres`)
    .max(128, 'A senha pode ter no máximo 128 caracteres'),
  consent: consentSchema,
});

const signupRoute = createRoute({
  method: 'post',
  path: '/v1/cadastro',
  summary: 'Cria a conta com os consentimentos da LGPD e já faz o login',
  request: {
    body: { content: { 'application/json': { schema: signupBodySchema } }, required: true },
  },
  responses: {
    201: {
      description: 'Conta criada. O cookie de sessão vem no cabeçalho Set-Cookie.',
      content: {
        'application/json': {
          schema: z.object({
            user: z.object({ id: z.string(), email: z.string(), name: z.string() }),
          }),
        },
      },
    },
    400: { description: 'Dados inválidos ou sem consentimento' },
    409: { description: 'E-mail já cadastrado' },
  },
});

export function registerSignupRoutes(app: OpenAPIHono<AppEnv>) {
  app.openapi(signupRoute, async (c) => {
    const body = c.req.valid('json');
    const auth = c.get('auth');
    const db = c.get('db');

    let result;
    try {
      result = await auth.api.signUpEmail({
        body: { name: body.name, email: body.email, password: body.password },
        returnHeaders: true,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      if (/already exists|exist/i.test(message)) {
        return c.json({ error: 'email_ja_cadastrado' }, 409);
      }
      throw error;
    }

    const user = result.response.user;
    try {
      await db.insert(consents).values({
        userId: user.id,
        termsVersion: body.consent.termsVersion,
        acceptedTerms: body.consent.acceptedTerms,
        acceptedHealthData: body.consent.acceptedHealthData,
      });
    } catch (error) {
      /* Sem consentimento guardado, a conta não pode existir: desfaz o cadastro. */
      await deleteUserAccount(db, user.id);
      throw error;
    }

    const setCookie = result.headers.get('set-cookie');
    if (setCookie) c.header('set-cookie', setCookie);
    return c.json({ user: { id: user.id, email: user.email, name: user.name } }, 201);
  });
}
