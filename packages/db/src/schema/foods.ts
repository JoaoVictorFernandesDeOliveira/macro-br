import { sql } from 'drizzle-orm';
import {
  check,
  date,
  index,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { foodSourceEnum, mealStatusEnum, mealTypeEnum, preparationEnum } from './enums.js';
import { users } from './users.js';

/**
 * Alimentos. O id diz a fonte (ex.: "taco:arroz-tipo-1-cozido").
 * Valores por 100 g; mín e máx são opcionais e vêm da fonte quando ela informa variação.
 */
export const foods = pgTable(
  'foods',
  {
    id: text('id').primaryKey(),
    source: foodSourceEnum('source').notNull(),
    name: text('name').notNull(),
    /** Nome sem acentos e em minúsculas, para a busca ("pao frances" acha "Pão, trigo, francês"). */
    searchName: text('search_name').notNull().default(''),
    /** Categoria da fonte (ex.: "Cereais e derivados"). */
    category: text('category'),
    /** Só para alimentos cadastrados pelo próprio usuário. */
    ownerUserId: uuid('owner_user_id').references(() => users.id, { onDelete: 'cascade' }),
    kcalPer100g: numeric('kcal_per_100g', { precision: 6, scale: 1, mode: 'number' }).notNull(),
    kcalPer100gMin: numeric('kcal_per_100g_min', { precision: 6, scale: 1, mode: 'number' }),
    kcalPer100gMax: numeric('kcal_per_100g_max', { precision: 6, scale: 1, mode: 'number' }),
    proteinPer100g: numeric('protein_per_100g', {
      precision: 5,
      scale: 2,
      mode: 'number',
    }).notNull(),
  },
  (t) => [
    index('foods_name_idx').on(t.name),
    index('foods_search_name_idx').on(t.searchName),
    check('foods_user_owner', sql`(${t.source} = 'user') = (${t.ownerUserId} is not null)`),
    check('foods_values', sql`${t.kcalPer100g} >= 0 and ${t.proteinPer100g} >= 0`),
  ],
);

export const meals = pgTable(
  'meals',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    date: date('date').notNull(),
    type: mealTypeEnum('type').notNull(),
    status: mealStatusEnum('status').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('meals_user_date_idx').on(t.userId, t.date)],
);

export const mealItems = pgTable(
  'meal_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    mealId: uuid('meal_id')
      .notNull()
      .references(() => meals.id, { onDelete: 'cascade' }),
    /**
     * Um alimento usado em refeições não pode ser apagado da base.
     * "no action" (e não "restrict") para que excluir a conta apague juntos
     * os alimentos próprios e as refeições que os usam.
     */
    foodId: text('food_id')
      .notNull()
      .references(() => foods.id, { onDelete: 'no action' }),
    quantityGrams: numeric('quantity_grams', { precision: 6, scale: 1, mode: 'number' }).notNull(),
    preparation: preparationEnum('preparation'),
    /** Ordem do alimento dentro da refeição (0, 1, 2...), na ordem em que foi registrado. */
    position: integer('position').notNull().default(0),
  },
  (t) => [
    index('meal_items_meal_idx').on(t.mealId),
    check('meal_items_quantity', sql`${t.quantityGrams} > 0 and ${t.quantityGrams} <= 5000`),
  ],
);
