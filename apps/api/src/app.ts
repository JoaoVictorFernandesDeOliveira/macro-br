import { createRoute, OpenAPIHono, z } from '@hono/zod-openapi';
import type { Database } from '@macro-br/db';
import type { Auth } from './auth.js';
import { registerAccountRoutes } from './modules/account.js';
import { registerAssessmentRoutes } from './modules/assessment.js';
import { registerFoodRoutes } from './modules/foods.js';
import { registerMealRoutes } from './modules/meals.js';
import { registerMeRoutes } from './modules/me.js';
import { registerSignupRoutes } from './modules/signup.js';
import { registerSummaryRoutes } from './modules/summary.js';
import { registerTrackingRoutes } from './modules/tracking.js';
import type { AppEnv } from './types.js';
import { cors } from 'hono/cors';

export interface AppDeps {
  db: Database;
  auth: Auth;
  /**
   * Endereços do app que podem chamar a API pelo navegador (CORS), com cookie de sessão.
   * Ex.: http://localhost:8081 (Expo web no computador). Vazio = nenhum.
   */
  allowedOrigins?: string[];
}

const healthRoute = createRoute({
  method: 'get',
  path: '/v1/saude',
  summary: 'Confere se a API está no ar (não precisa de login)',
  responses: {
    200: {
      description: 'API no ar',
      content: { 'application/json': { schema: z.object({ status: z.literal('ok') }) } },
    },
  },
});

/**
 * Monta a API. O banco e a autenticação chegam de fora: PGlite nos testes,
 * Neon em produção. Assim a mesma API roda nos dois lugares.
 */
export function createApp({ db, auth, allowedOrigins = [] }: AppDeps) {
  const app = new OpenAPIHono<AppEnv>({
    defaultHook: (result, c) => {
      if (!result.success) {
        return c.json(
          {
            error: 'dados_invalidos',
            issues: result.error.issues.map((i) => ({
              path: i.path.join('.'),
              message: i.message,
            })),
          },
          400,
        );
      }
      return undefined;
    },
  });

  if (allowedOrigins.length > 0) {
    app.use(
      '*',
      cors({
        origin: allowedOrigins,
        credentials: true,
        allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowHeaders: ['Content-Type'],
        exposeHeaders: ['Content-Disposition'],
      }),
    );
  }

  app.use('*', async (c, next) => {
    c.set('db', db);
    c.set('auth', auth);
    await next();
  });

  /* Rotas do Better Auth: login, logout, sessão (ex.: POST /api/auth/sign-in/email). */
  app.on(['GET', 'POST'], '/api/auth/*', (c) => auth.handler(c.req.raw));

  app.openapi(healthRoute, (c) => c.json({ status: 'ok' as const }, 200));

  registerSignupRoutes(app);
  registerMeRoutes(app);
  registerAccountRoutes(app);
  registerAssessmentRoutes(app);
  registerTrackingRoutes(app);
  registerFoodRoutes(app);
  registerMealRoutes(app);
  registerSummaryRoutes(app);

  app.doc('/v1/openapi.json', {
    openapi: '3.1.0',
    info: { title: 'MacroBR API', version: '0.1.0' },
  });

  return app;
}

export type App = ReturnType<typeof createApp>;
