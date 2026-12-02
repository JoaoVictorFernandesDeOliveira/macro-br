import { createRoute, type OpenAPIHono, z } from '@hono/zod-openapi';
import {
  assessmentSchema,
  hidesCaloriesByDefault,
  professionalTargetsSchema,
  requiresMonitoringMode,
  type Assessment,
} from '@macro-br/contracts';
import {
  bmrMifflinStJeorV1,
  calorieTargetByGoalV1,
  formatReference,
  proteinMinimumResistanceTrainingV1,
  RULES,
  tdeeFactorialV1,
  type WarningCode,
} from '@macro-br/core';
import { assessments, assessmentTrainings, professionalTargets, targets } from '@macro-br/db';
import { desc, eq } from 'drizzle-orm';
import { requireSession } from '../require-session.js';
import { todayInBrazil } from '../today.js';
import type { AppEnv } from '../types.js';

type Metric = 'bmr_kcal' | 'energy_kcal' | 'intake_kcal' | 'protein_g' | 'weekly_loss_kg';

interface CalculatedTarget {
  metric: Metric;
  min: number;
  avg: number;
  max: number;
  ruleId: string;
  ruleVersion: number;
}

/**
 * Calcula as metas de uma avaliação com as regras do packages/core.
 * Com condição de saúde (modo acompanhamento), o app não calcula metas.
 */
export function calculateTargets(assessment: Assessment): {
  targets: CalculatedTarget[];
  warnings: WarningCode[];
} {
  if (requiresMonitoringMode(assessment)) return { targets: [], warnings: [] };

  const bmr = bmrMifflinStJeorV1({
    sex: assessment.sex,
    weightKg: assessment.weightKg,
    heightCm: assessment.heightCm,
    ageYears: assessment.ageYears,
  });
  const result: CalculatedTarget[] = [
    { metric: 'bmr_kcal', ...bmr.value, ruleId: bmr.rule.id, ruleVersion: bmr.rule.version },
  ];
  const warnings = [...bmr.warnings];

  /* Gasto do dia: rotina (FAO/OMS/UNU, 2004) + treinos (Compendium 2024). */
  const tdee = tdeeFactorialV1({
    bmr: bmr.value,
    weightKg: assessment.weightKg,
    ageYears: assessment.ageYears,
    dailyRoutine: assessment.dailyRoutine,
    trainings: assessment.trainings,
  });
  result.push({
    metric: 'energy_kcal',
    ...tdee.value.total,
    ruleId: tdee.rule.id,
    ruleVersion: tdee.rule.version,
  });
  warnings.push(...tdee.warnings);

  /* Quanto comer, pelo objetivo (déficit, superávit, recomposição ou manutenção). */
  const intake = calorieTargetByGoalV1({
    energyExpenditure: tdee.value.total,
    weightKg: assessment.weightKg,
    goal: assessment.goal,
  });
  const intakeRule = { ruleId: intake.rule.id, ruleVersion: intake.rule.version };
  result.push({ metric: 'intake_kcal', ...intake.value.kcal, ...intakeRule });
  if (intake.value.weeklyLossKg) {
    result.push({ metric: 'weekly_loss_kg', ...intake.value.weeklyLossKg, ...intakeRule });
  }
  warnings.push(...intake.warnings);

  /* A regra de proteína mínima (Morton et al., 2018) vale para quem faz musculação. */
  if (assessment.trainings.some((t) => t.type === 'resistance')) {
    const protein = proteinMinimumResistanceTrainingV1({ weightKg: assessment.weightKg });
    const grams = protein.value.gramsPerDay;
    result.push({
      metric: 'protein_g',
      min: grams,
      avg: grams,
      max: grams,
      ruleId: protein.rule.id,
      ruleVersion: protein.rule.version,
    });
    warnings.push(...protein.warnings);
  }

  /* O mesmo aviso pode vir de duas regras (ex.: idade fora da TMB e do Compendium). */
  return { targets: result, warnings: [...new Set(warnings)] };
}

/** Título e fontes de uma regra, para a tela "Por que esse valor?". */
function explainRule(ruleId: string, ruleVersion: number) {
  const rule = RULES.find((r) => r.id === ruleId && r.version === ruleVersion);
  if (!rule) return { title: ruleId, references: [] as string[] };
  return { title: rule.title, references: rule.references.map(formatReference) };
}

const targetResponse = z.object({
  metric: z.enum(['bmr_kcal', 'energy_kcal', 'intake_kcal', 'protein_g', 'weekly_loss_kg']),
  min: z.number(),
  avg: z.number(),
  max: z.number(),
  rule: z.object({ id: z.string(), version: z.number() }),
  why: z.object({ title: z.string(), references: z.array(z.string()) }),
});

const assessmentResultSchema = z.object({
  assessmentId: z.string(),
  monitoringMode: z.boolean(),
  hidesCaloriesByDefault: z.boolean(),
  targets: z.array(targetResponse),
  warnings: z.array(z.string()),
});

const postRoute = createRoute({
  method: 'post',
  path: '/v1/avaliacao',
  summary: 'Salva uma avaliação e calcula as metas de referência',
  middleware: [requireSession] as const,
  request: {
    body: { content: { 'application/json': { schema: assessmentSchema } }, required: true },
  },
  responses: {
    201: {
      description: 'Avaliação salva',
      content: { 'application/json': { schema: assessmentResultSchema } },
    },
    400: { description: 'Dados inválidos' },
    401: { description: 'Sem login' },
  },
});

const currentRoute = createRoute({
  method: 'get',
  path: '/v1/avaliacao/atual',
  summary: 'A avaliação mais recente, com as metas e as fontes',
  middleware: [requireSession] as const,
  responses: {
    200: {
      description: 'Avaliação atual',
      content: {
        'application/json': {
          schema: assessmentResultSchema.extend({
            assessment: assessmentSchema,
            professionalTargets: professionalTargetsSchema.nullable(),
          }),
        },
      },
    },
    401: { description: 'Sem login' },
    404: { description: 'Ainda não fez a avaliação' },
  },
});

const professionalRoute = createRoute({
  method: 'put',
  path: '/v1/metas-profissional',
  summary: 'Salva as metas definidas pelo médico ou nutricionista (modo acompanhamento)',
  middleware: [requireSession] as const,
  request: {
    body: {
      content: { 'application/json': { schema: professionalTargetsSchema } },
      required: true,
    },
  },
  responses: {
    200: {
      description: 'Metas salvas',
      content: { 'application/json': { schema: professionalTargetsSchema } },
    },
    400: { description: 'Dados inválidos' },
    401: { description: 'Sem login' },
    409: { description: 'Só no modo acompanhamento (com condição de saúde marcada)' },
  },
});

export function registerAssessmentRoutes(app: OpenAPIHono<AppEnv>) {
  app.openapi(postRoute, async (c) => {
    const input = c.req.valid('json');
    const userId = c.get('user').id;
    const { targets: calculated, warnings } = calculateTargets(input);
    const validFrom = todayInBrazil();

    const assessmentId = await c.get('db').transaction(async (tx) => {
      const [row] = await tx
        .insert(assessments)
        .values({
          userId,
          sex: input.sex,
          ageYears: input.ageYears,
          weightKg: input.weightKg,
          heightCm: input.heightCm,
          goal: input.goal,
          dailyRoutine: input.dailyRoutine,
          bodyFatPercent: input.bodyFatPercent,
          waistCm: input.waistCm,
          healthConditions: input.healthConditions,
        })
        .returning({ id: assessments.id });
      if (!row) throw new Error('Falha ao salvar a avaliação');

      if (input.trainings.length > 0) {
        await tx
          .insert(assessmentTrainings)
          .values(input.trainings.map((t) => ({ assessmentId: row.id, ...t })));
      }
      if (calculated.length > 0) {
        await tx
          .insert(targets)
          .values(calculated.map((t) => ({ userId, assessmentId: row.id, validFrom, ...t })));
      }
      return row.id;
    });

    return c.json(
      {
        assessmentId,
        monitoringMode: requiresMonitoringMode(input),
        hidesCaloriesByDefault: hidesCaloriesByDefault(input),
        targets: calculated.map((t) => ({
          metric: t.metric,
          min: t.min,
          avg: t.avg,
          max: t.max,
          rule: { id: t.ruleId, version: t.ruleVersion },
          why: explainRule(t.ruleId, t.ruleVersion),
        })),
        warnings,
      },
      201,
    );
  });

  app.openapi(currentRoute, async (c) => {
    const db = c.get('db');
    const userId = c.get('user').id;

    const [row] = await db
      .select()
      .from(assessments)
      .where(eq(assessments.userId, userId))
      .orderBy(desc(assessments.createdAt))
      .limit(1);
    if (!row) return c.json({ error: 'sem_avaliacao' }, 404);

    const trainingRows = await db
      .select()
      .from(assessmentTrainings)
      .where(eq(assessmentTrainings.assessmentId, row.id));
    const targetRows = await db.select().from(targets).where(eq(targets.assessmentId, row.id));
    const [pro] = await db
      .select()
      .from(professionalTargets)
      .where(eq(professionalTargets.userId, userId))
      .orderBy(desc(professionalTargets.createdAt))
      .limit(1);

    const assessment: Assessment = {
      sex: row.sex,
      ageYears: row.ageYears,
      weightKg: row.weightKg,
      heightCm: row.heightCm,
      goal: row.goal,
      dailyRoutine: row.dailyRoutine,
      trainings: trainingRows.map((t) => ({
        type: t.type,
        timesPerWeek: t.timesPerWeek,
        avgMinutes: t.avgMinutes,
      })),
      ...(row.bodyFatPercent !== null ? { bodyFatPercent: row.bodyFatPercent } : {}),
      ...(row.waistCm !== null ? { waistCm: row.waistCm } : {}),
      healthConditions: row.healthConditions,
    };
    const monitoringMode = requiresMonitoringMode(assessment);

    return c.json(
      {
        assessmentId: row.id,
        assessment,
        monitoringMode,
        hidesCaloriesByDefault: hidesCaloriesByDefault(assessment),
        targets: targetRows.map((t) => ({
          metric: t.metric,
          min: t.min,
          avg: t.avg,
          max: t.max,
          rule: { id: t.ruleId, version: t.ruleVersion },
          why: explainRule(t.ruleId, t.ruleVersion),
        })),
        /* Os avisos são recalculados: dependem só da idade e da regra usada. */
        warnings: calculateTargets(assessment).warnings,
        professionalTargets:
          monitoringMode && pro
            ? {
                setBy: pro.setBy,
                showCalories: pro.showCalories,
                ...(pro.kcalPerDay !== null ? { kcalPerDay: pro.kcalPerDay } : {}),
                ...(pro.proteinGramsPerDay !== null
                  ? { proteinGramsPerDay: pro.proteinGramsPerDay }
                  : {}),
                ...(pro.waterLitersPerDay !== null
                  ? { waterLitersPerDay: pro.waterLitersPerDay }
                  : {}),
              }
            : null,
      },
      200,
    );
  });

  app.openapi(professionalRoute, async (c) => {
    const input = c.req.valid('json');
    const db = c.get('db');
    const userId = c.get('user').id;

    const [latest] = await db
      .select({ healthConditions: assessments.healthConditions })
      .from(assessments)
      .where(eq(assessments.userId, userId))
      .orderBy(desc(assessments.createdAt))
      .limit(1);
    if (!latest || !requiresMonitoringMode(latest)) {
      return c.json({ error: 'disponivel_so_no_modo_acompanhamento' }, 409);
    }

    await db.insert(professionalTargets).values({ userId, ...input });
    return c.json(input, 200);
  });
}
