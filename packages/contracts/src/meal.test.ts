import { describe, expect, it } from 'vitest';
import { mealSchema, type Meal } from './meal.js';

/** O café da manhã de exemplo da tela Diário. */
const cafe: Meal = {
  date: '2026-12-01',
  type: 'breakfast',
  status: 'eaten',
  items: [
    { foodId: 'taco:pao-frances', quantityGrams: 50 },
    { foodId: 'taco:ovo-galinha-inteiro', quantityGrams: 150, preparation: 'with_butter' },
    { foodId: 'taco:iogurte-natural', quantityGrams: 170 },
  ],
};

describe('mealSchema', () => {
  it('aceita uma refeição com modo de preparo', () => {
    expect(mealSchema.parse(cafe)).toEqual(cafe);
  });

  it('aceita uma refeição planejada', () => {
    expect(mealSchema.safeParse({ ...cafe, type: 'dinner', status: 'planned' }).success).toBe(true);
  });

  it.each([
    ['refeição sem alimentos', { items: [] }],
    ['data em outro formato', { date: '01/12/2026' }],
    ['tipo de refeição desconhecido', { type: 'ceia' }],
    ['quantidade zero', { items: [{ foodId: 'taco:arroz', quantityGrams: 0 }] }],
    [
      'preparo desconhecido',
      { items: [{ foodId: 'taco:arroz', quantityGrams: 100, preparation: 'micro-ondas' }] },
    ],
  ])('rejeita %s', (_nome, override) => {
    expect(mealSchema.safeParse({ ...cafe, ...override }).success).toBe(false);
  });
});
