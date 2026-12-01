import { z } from 'zod';

/**
 * Metas definidas pelo médico ou nutricionista (modo acompanhamento).
 * Todas opcionais: o que ficar vazio é só registrado, sem comparação com meta.
 */
export const professionalTargetsSchema = z.strictObject({
  setBy: z.enum(['doctor', 'nutritionist']),
  kcalPerDay: z.int().min(500, 'Mínimo de 500 kcal').max(6000, 'Máximo de 6000 kcal').optional(),
  proteinGramsPerDay: z.number().min(0).max(400, 'Máximo de 400 g').optional(),
  waterLitersPerDay: z.number().min(0.5, 'Mínimo de 0,5 L').max(10, 'Máximo de 10 L').optional(),
  /** Mostrar os números de calorias nas telas. Para histórico de transtorno alimentar começa em false. */
  showCalories: z.boolean(),
});
export type ProfessionalTargets = z.infer<typeof professionalTargetsSchema>;
