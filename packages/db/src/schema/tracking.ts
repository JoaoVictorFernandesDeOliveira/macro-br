import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  date,
  index,
  integer,
  numeric,
  pgTable,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { trainingTypeEnum } from './enums.js';
import { users } from './users.js';

const userRef = () =>
  uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' });

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();

export const weightEntries = pgTable(
  'weight_entries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: userRef(),
    date: date('date').notNull(),
    weightKg: numeric('weight_kg', { precision: 5, scale: 2, mode: 'number' }).notNull(),
    fasting: boolean('fasting').notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index('weight_entries_user_date_idx').on(t.userId, t.date),
    check('weight_entries_weight', sql`${t.weightKg} between 30 and 400`),
  ],
);

export const measurementEntries = pgTable(
  'measurement_entries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: userRef(),
    date: date('date').notNull(),
    waistCm: numeric('waist_cm', { precision: 5, scale: 1, mode: 'number' }),
    hipCm: numeric('hip_cm', { precision: 5, scale: 1, mode: 'number' }),
    armCm: numeric('arm_cm', { precision: 5, scale: 1, mode: 'number' }),
    thighCm: numeric('thigh_cm', { precision: 5, scale: 1, mode: 'number' }),
    createdAt: createdAt(),
  },
  (t) => [
    index('measurement_entries_user_date_idx').on(t.userId, t.date),
    check(
      'measurement_entries_at_least_one',
      sql`coalesce(${t.waistCm}, ${t.hipCm}, ${t.armCm}, ${t.thighCm}) is not null`,
    ),
  ],
);

export const waterEntries = pgTable(
  'water_entries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: userRef(),
    date: date('date').notNull(),
    milliliters: integer('milliliters').notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index('water_entries_user_date_idx').on(t.userId, t.date),
    check('water_entries_ml', sql`${t.milliliters} between 50 and 3000`),
  ],
);

export const workoutEntries = pgTable(
  'workout_entries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: userRef(),
    date: date('date').notNull(),
    type: trainingTypeEnum('type').notNull(),
    minutes: integer('minutes').notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index('workout_entries_user_date_idx').on(t.userId, t.date),
    check('workout_entries_minutes', sql`${t.minutes} between 1 and 600`),
  ],
);
