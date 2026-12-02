import { z } from 'zod';
import { dateSchema } from './common.js';

export const mealTypeSchema = z.enum(['breakfast', 'lunch', 'afternoon_snack', 'dinner', 'snack']);
export type MealType = z.infer<typeof mealTypeSchema>;

/**
 * Modo de preparo. Por enquanto só é guardado e mostrado: as calorias vêm do alimento escolhido,
 * e a TACO já separa cru, cozido, grelhado e frito (ex.: "Frango, peito, sem pele, grelhado").
 * Ajustar calorias pelo preparo (ex.: óleo da fritura) precisa de uma regra com fonte própria.
 */
export const preparationSchema = z.enum([
  'raw',
  'cooked',
  'grilled',
  'roasted',
  'fried',
  'air_fryer',
  'with_oil',
  'with_butter',
]);
export type Preparation = z.infer<typeof preparationSchema>;

/** Um alimento dentro de uma refeição. */
export const mealItemSchema = z.strictObject({
  /** Id do alimento na base (TACO, TBCA, USDA, Open Food Facts ou do usuário). */
  foodId: z.string().min(1, 'Escolha um alimento'),
  quantityGrams: z
    .number()
    .positive('Quantidade deve ser maior que zero')
    .max(5000, 'Máximo de 5 kg'),
  preparation: preparationSchema.optional(),
});
export type MealItem = z.infer<typeof mealItemSchema>;

export const mealSchema = z.strictObject({
  date: dateSchema,
  type: mealTypeSchema,
  /** "eaten" = já comido; "planned" = planejado (aparece tracejado na tela Hoje). */
  status: z.enum(['eaten', 'planned']),
  items: z.array(mealItemSchema).min(1, 'A refeição precisa de pelo menos um alimento'),
});
export type Meal = z.infer<typeof mealSchema>;
