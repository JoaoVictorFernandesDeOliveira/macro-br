import { MIN_AGE_YEARS } from '@macro-br/contracts';
import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  date,
  index,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import {
  dailyRoutineEnum,
  goalEnum,
  healthConditionEnum,
  sexEnum,
  targetMetricEnum,
  targetSetByEnum,
  trainingTypeEnum,
} from './enums.js';
import { users } from './users.js';

/** Avaliação inicial. Cada reavaliação (peso novo, dados editados) vira uma linha nova. */
export const assessments = pgTable(
  'assessments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    sex: sexEnum('sex').notNull(),
    ageYears: integer('age_years').notNull(),
    weightKg: numeric('weight_kg', { precision: 5, scale: 2, mode: 'number' }).notNull(),
    heightCm: numeric('height_cm', { precision: 5, scale: 1, mode: 'number' }).notNull(),
    goal: goalEnum('goal').notNull(),
    dailyRoutine: dailyRoutineEnum('daily_routine').notNull(),
    bodyFatPercent: numeric('body_fat_percent', { precision: 4, scale: 1, mode: 'number' }),
    waistCm: numeric('waist_cm', { precision: 5, scale: 1, mode: 'number' }),
    /** Vazio = "Nenhuma". Qualquer condição ativa o modo acompanhamento. */
    healthConditions: healthConditionEnum('health_conditions')
      .array()
      .notNull()
      .default(sql`'{}'`),
  },
  (t) => [
    index('assessments_user_idx').on(t.userId, t.createdAt),
    check('assessments_min_age', sql`${t.ageYears} >= ${sql.raw(String(MIN_AGE_YEARS))}`),
    check('assessments_weight', sql`${t.weightKg} between 30 and 400`),
    check('assessments_height', sql`${t.heightCm} between 100 and 250`),
  ],
);

/** Treinos de uma avaliação: cada tipo uma vez, com frequência e duração. Nenhuma linha = não treina. */
export const assessmentTrainings = pgTable(
  'assessment_trainings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    assessmentId: uuid('assessment_id')
      .notNull()
      .references(() => assessments.id, { onDelete: 'cascade' }),
    type: trainingTypeEnum('type').notNull(),
    timesPerWeek: integer('times_per_week').notNull(),
    avgMinutes: integer('avg_minutes').notNull(),
  },
  (t) => [
    unique('assessment_trainings_one_per_type').on(t.assessmentId, t.type),
    check('assessment_trainings_times', sql`${t.timesPerWeek} between 1 and 14`),
    check('assessment_trainings_minutes', sql`${t.avgMinutes} between 15 and 240`),
  ],
);

/**
 * Metas calculadas pelo app, sempre em faixa mín–média–máx e com a regra que as gerou.
 * Guardar rule_id + rule_version é o que permite mostrar a "meta da época" nas semanas antigas.
 */
export const targets = pgTable(
  'targets',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    assessmentId: uuid('assessment_id')
      .notNull()
      .references(() => assessments.id, { onDelete: 'cascade' }),
    metric: targetMetricEnum('metric').notNull(),
    min: numeric('min', { precision: 8, scale: 2, mode: 'number' }).notNull(),
    avg: numeric('avg', { precision: 8, scale: 2, mode: 'number' }).notNull(),
    max: numeric('max', { precision: 8, scale: 2, mode: 'number' }).notNull(),
    ruleId: text('rule_id').notNull(),
    ruleVersion: integer('rule_version').notNull(),
    validFrom: date('valid_from').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('targets_user_metric_idx').on(t.userId, t.metric, t.validFrom),
    check('targets_range', sql`${t.min} <= ${t.avg} and ${t.avg} <= ${t.max}`),
    check('targets_rule_version', sql`${t.ruleVersion} >= 1`),
  ],
);

/** Metas definidas pelo médico ou nutricionista (modo acompanhamento). A mais recente vale. */
export const professionalTargets = pgTable(
  'professional_targets',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    setBy: targetSetByEnum('set_by').notNull(),
    kcalPerDay: integer('kcal_per_day'),
    proteinGramsPerDay: numeric('protein_grams_per_day', {
      precision: 5,
      scale: 1,
      mode: 'number',
    }),
    waterLitersPerDay: numeric('water_liters_per_day', { precision: 4, scale: 2, mode: 'number' }),
    showCalories: boolean('show_calories').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('professional_targets_user_idx').on(t.userId, t.createdAt)],
);
