import { z } from 'zod';
import { trainingTypeSchema } from './assessment.js';
import { dateSchema } from './common.js';

/** Pesagem. O app orienta pesar em jejum, sem roupa e no mesmo horário. */
export const weightEntrySchema = z.strictObject({
  date: dateSchema,
  weightKg: z.number().min(30, 'Peso mínimo de 30 kg').max(400, 'Peso máximo de 400 kg'),
  fasting: z.boolean(),
});
export type WeightEntry = z.infer<typeof weightEntrySchema>;

const optionalCm = z.number().min(10, 'Mínimo de 10 cm').max(300, 'Máximo de 300 cm').optional();

/** Medidas corporais. Todas opcionais, mas pelo menos uma precisa ser informada. */
export const measurementsEntrySchema = z
  .strictObject({
    date: dateSchema,
    waistCm: optionalCm,
    hipCm: optionalCm,
    armCm: optionalCm,
    thighCm: optionalCm,
  })
  .refine(
    (m) => [m.waistCm, m.hipCm, m.armCm, m.thighCm].some((v) => v !== undefined),
    'Informe pelo menos uma medida',
  );
export type MeasurementsEntry = z.infer<typeof measurementsEntrySchema>;

export const waterEntrySchema = z.strictObject({
  date: dateSchema,
  milliliters: z.int().min(50, 'Mínimo de 50 ml').max(3000, 'Máximo de 3000 ml por registro'),
});
export type WaterEntry = z.infer<typeof waterEntrySchema>;

/** Um treino feito no dia (diferente do treino "planejado" da avaliação). */
export const workoutEntrySchema = z.strictObject({
  date: dateSchema,
  type: trainingTypeSchema,
  minutes: z.int().min(1, 'Mínimo de 1 minuto').max(600, 'Máximo de 600 minutos'),
});
export type WorkoutEntry = z.infer<typeof workoutEntrySchema>;
