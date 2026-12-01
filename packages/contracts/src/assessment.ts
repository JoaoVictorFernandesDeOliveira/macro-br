import { z } from 'zod';
import { hasNoDuplicates, sexSchema } from './common.js';

/** Objetivo: apenas um. Perder gordura + ganhar massa ao mesmo tempo é a recomposição. */
export const goalSchema = z.enum(['lose_fat', 'gain_muscle', 'recomposition', 'maintain']);
export type Goal = z.infer<typeof goalSchema>;

/** Movimento no dia a dia, sem contar os treinos. Não depende de a pessoa trabalhar. */
export const dailyRoutineSchema = z.enum(['mostly_sitting', 'on_feet_part', 'very_active']);
export type DailyRoutine = z.infer<typeof dailyRoutineSchema>;

export const trainingTypeSchema = z.enum(['resistance', 'cardio', 'sport']);
export type TrainingType = z.infer<typeof trainingTypeSchema>;

/** Um tipo de treino com frequência e duração médias. */
export const trainingSchema = z.strictObject({
  type: trainingTypeSchema,
  timesPerWeek: z
    .int()
    .min(1, 'Mínimo de 1 vez por semana')
    .max(14, 'Máximo de 14 vezes por semana'),
  avgMinutes: z
    .int()
    .min(15, 'Duração mínima de 15 minutos')
    .max(240, 'Duração máxima de 240 minutos'),
});
export type Training = z.infer<typeof trainingSchema>;

/**
 * Condições de saúde. Lista vazia = "Nenhuma".
 * Qualquer condição marcada ativa o modo acompanhamento.
 */
export const healthConditionSchema = z.enum([
  'pregnancy_or_breastfeeding',
  'diabetes',
  'kidney_disease',
  'eating_disorder_history',
]);
export type HealthCondition = z.infer<typeof healthConditionSchema>;

/** Idade mínima para usar o app. */
export const MIN_AGE_YEARS = 18;

export const assessmentSchema = z.strictObject({
  sex: sexSchema,
  ageYears: z
    .int('Idade deve ser um número inteiro')
    .min(MIN_AGE_YEARS, `O MacroBR é para maiores de ${MIN_AGE_YEARS} anos`)
    .max(120, 'Idade inválida'),
  weightKg: z.number().min(30, 'Peso mínimo de 30 kg').max(400, 'Peso máximo de 400 kg'),
  heightCm: z.number().min(100, 'Altura mínima de 100 cm').max(250, 'Altura máxima de 250 cm'),
  goal: goalSchema,
  dailyRoutine: dailyRoutineSchema,
  /** Lista vazia = "Não treino no momento". */
  trainings: z
    .array(trainingSchema)
    .max(3)
    .refine((t) => hasNoDuplicates(t.map((x) => x.type)), 'Cada tipo de treino aparece uma vez só'),
  /** Opcional: % de gordura por bioimpedância. */
  bodyFatPercent: z.number().min(3, 'Mínimo de 3%').max(70, 'Máximo de 70%').optional(),
  /** Opcional: medida da cintura. */
  waistCm: z.number().min(40, 'Mínimo de 40 cm').max(250, 'Máximo de 250 cm').optional(),
  healthConditions: z
    .array(healthConditionSchema)
    .refine(hasNoDuplicates, 'Cada condição aparece uma vez só'),
});
export type Assessment = z.infer<typeof assessmentSchema>;

/** Qualquer condição de saúde marcada leva ao modo acompanhamento (sem metas calculadas pelo app). */
export function requiresMonitoringMode(assessment: Pick<Assessment, 'healthConditions'>): boolean {
  return assessment.healthConditions.length > 0;
}

/** Com histórico de transtorno alimentar, os números de calorias começam escondidos. */
export function hidesCaloriesByDefault(assessment: Pick<Assessment, 'healthConditions'>): boolean {
  return assessment.healthConditions.includes('eating_disorder_history');
}
