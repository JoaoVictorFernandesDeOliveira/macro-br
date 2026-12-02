import { OpenAPIHono } from '@hono/zod-openapi';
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

export interface AppDeps {
  db: Database;
  auth: Auth;
}

/**
 * Monta a API. O banco e a autenticação chegam de fora: PGlite nos testes,
 * Neon em produção. Assim a mesma API roda nos dois lugares.
 */
export function createApp({ db, auth }: AppDeps) {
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

  app.use('*', async (c, next) => {
    c.set('db', db);
    c.set('auth', auth);
    await next();
  });

  /* Rotas do Better Auth: login, logout, sessão (ex.: POST /api/auth/sign-in/email). */
  app.on(['GET', 'POST'], '/api/auth/*', (c) => auth.handler(c.req.raw));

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
