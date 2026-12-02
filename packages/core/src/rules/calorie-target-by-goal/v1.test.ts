import { describe, expect, it } from 'vitest';
import { calorieTargetByGoalV1, kgFromEnergyBalance, type CalorieTargetInput } from './v1.js';

/** Gasto do exemplo (homem, 80 kg, sentado, musculação 4x60): média ≈ 2921,53 kcal. */
const GET = 1780 * 1.545 + (3.75 * 80 * 4) / 7;
const base: CalorieTargetInput = {
  energyExpenditure: { min: 2357.09, avg: GET, max: 3537.59 },
  weightKg: 80,
  goal: 'lose_fat',
};

describe('calorie-target-by-goal@v1', () => {
  it('perder gordura: déficit para perder 0,5–1% do peso por semana (80 kg → 0,4–0,8 kg)', () => {
    const { value } = calorieTargetByGoalV1(base);

    // 0,8 kg × 7700 ÷ 7 = 880 kcal; 0,6 kg → 660; 0,4 kg → 440
    expect(value.kcal.min).toBeCloseTo(GET - 880, 6);
    expect(value.kcal.avg).toBeCloseTo(GET - 660, 6);
    expect(value.kcal.max).toBeCloseTo(GET - 440, 6);
    expect(value.weeklyLossKg?.min).toBeCloseTo(0.4, 6);
    expect(value.weeklyLossKg?.avg).toBeCloseTo(0.6, 6);
    expect(value.weeklyLossKg?.max).toBeCloseTo(0.8, 6);
  });

  it('ganhar massa: 10–20% acima do gasto', () => {
    const { value } = calorieTargetByGoalV1({ ...base, goal: 'gain_muscle' });

    expect(value.kcal.min).toBeCloseTo(GET * 1.1, 6);
    expect(value.kcal.avg).toBeCloseTo(GET * 1.15, 6);
    expect(value.kcal.max).toBeCloseTo(GET * 1.2, 6);
    expect(value.weeklyLossKg).toBeNull();
  });

  it('recomposição: do gasto até 250 kcal abaixo', () => {
    const { value } = calorieTargetByGoalV1({ ...base, goal: 'recomposition' });

    expect(value.kcal.min).toBeCloseTo(GET - 250, 6);
    expect(value.kcal.avg).toBeCloseTo(GET - 125, 6);
    expect(value.kcal.max).toBeCloseTo(GET, 6);
  });

  it('manter: o próprio gasto médio', () => {
    const { value } = calorieTargetByGoalV1({ ...base, goal: 'maintain' });

    expect(value.kcal).toEqual({ min: GET, avg: GET, max: GET });
  });

  it('informa qual regra e versão gerou o valor', () => {
    expect(calorieTargetByGoalV1(base).rule).toEqual({ id: 'calorie-target-by-goal', version: 1 });
  });

  it.each([
    ['peso zero', { ...base, weightKg: 0 }],
    ['gasto inválido', { ...base, energyExpenditure: { min: 0, avg: 0, max: 0 } }],
  ])('rejeita %s', (_, input) => {
    expect(() => calorieTargetByGoalV1(input)).toThrow(RangeError);
  });
});

describe('kgFromEnergyBalance', () => {
  it('7.700 kcal de déficit ≈ 1 kg', () => {
    expect(kgFromEnergyBalance(7700)).toBe(1);
    expect(kgFromEnergyBalance(3850)).toBe(0.5);
  });
});
