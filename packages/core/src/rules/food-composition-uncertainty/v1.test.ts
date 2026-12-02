import { describe, expect, it } from 'vitest';
import { foodCompositionUncertaintyV1 } from './v1.js';

describe('food-composition-uncertainty@v1', () => {
  it('pão francês (50 g = 150 kcal e 4 g de proteína) vira faixa de ±10%', () => {
    const { value } = foodCompositionUncertaintyV1({ kcal: 150, proteinGrams: 4 });

    expect(value.kcal.min).toBeCloseTo(135, 6);
    expect(value.kcal.avg).toBe(150);
    expect(value.kcal.max).toBeCloseTo(165, 6);
    expect(value.proteinGrams.min).toBeCloseTo(3.6, 6);
    expect(value.proteinGrams.max).toBeCloseTo(4.4, 6);
  });

  it('zero continua zero (ex.: óleo não tem proteína)', () => {
    const { value } = foodCompositionUncertaintyV1({ kcal: 88, proteinGrams: 0 });

    expect(value.proteinGrams).toEqual({ min: 0, avg: 0, max: 0 });
  });

  it('informa qual regra e versão gerou o valor', () => {
    const result = foodCompositionUncertaintyV1({ kcal: 100, proteinGrams: 10 });

    expect(result.rule).toEqual({ id: 'food-composition-uncertainty', version: 1 });
    expect(result.warnings).toEqual([]);
  });

  it.each([
    [-1, 0],
    [0, -1],
    [Number.NaN, 0],
    [0, Number.POSITIVE_INFINITY],
  ])('rejeita valores inválidos (kcal %s, proteína %s)', (kcal, proteinGrams) => {
    expect(() => foodCompositionUncertaintyV1({ kcal, proteinGrams })).toThrow(RangeError);
  });
});
