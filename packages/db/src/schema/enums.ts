import {
  dailyRoutineSchema,
  goalSchema,
  healthConditionSchema,
  mealTypeSchema,
  preparationSchema,
  professionalTargetsSchema,
  sexSchema,
  trainingTypeSchema,
} from '@macro-br/contracts';
import { pgEnum } from 'drizzle-orm/pg-core';
import { enumValues } from './enum-values.js';

/*
 * Os valores dos enums vêm do packages/contracts: uma opção nova (ex.: um novo
 * tipo de treino) é adicionada só lá, e a migration seguinte leva a mudança ao banco.
 */

export const sexEnum = pgEnum('sex', enumValues(sexSchema.options));
export const goalEnum = pgEnum('goal', enumValues(goalSchema.options));
export const dailyRoutineEnum = pgEnum('daily_routine', enumValues(dailyRoutineSchema.options));
export const trainingTypeEnum = pgEnum('training_type', enumValues(trainingTypeSchema.options));
export const healthConditionEnum = pgEnum(
  'health_condition',
  enumValues(healthConditionSchema.options),
);
export const mealTypeEnum = pgEnum('meal_type', enumValues(mealTypeSchema.options));
export const preparationEnum = pgEnum('preparation', enumValues(preparationSchema.options));
export const mealStatusEnum = pgEnum('meal_status', ['eaten', 'planned']);
export const targetSetByEnum = pgEnum(
  'target_set_by',
  enumValues(professionalTargetsSchema.shape.setBy.options),
);

/** Tema do app: segue o celular por padrão. */
export const themeEnum = pgEnum('theme', ['system', 'light', 'dark']);

/** De onde vêm os dados de um alimento. */
export const foodSourceEnum = pgEnum('food_source', [
  'taco',
  'tbca',
  'usda',
  'open_food_facts',
  'user',
]);

/** O que uma meta calculada mede. */
export const targetMetricEnum = pgEnum('target_metric', [
  'bmr_kcal',
  'energy_kcal',
  /** Meta de calorias para comer por dia (pelo objetivo). */
  'intake_kcal',
  'protein_g',
  'weekly_loss_kg',
]);
