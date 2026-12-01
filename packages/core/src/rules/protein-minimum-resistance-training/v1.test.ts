import { describe, expect, it } from 'vitest';
import { proteinMinimumResistanceTrainingV1 } from './v1.js';

describe('protein-minimum-resistance-training@v1', () => {
  it('usa 1,6 g/kg/dia', () => {
    const result = proteinMinimumResistanceTrainingV1({ weightKg: 80 });

    expect(result.value.gramsPerKg).toBe(1.6);
  });

  it.each([
    [80, 128],
    [62.5, 100],
    [100, 160],
  ])('pessoa de %s kg precisa de no mínimo %s g/dia', (weightKg, expected) => {
    const result = proteinMinimumResistanceTrainingV1({ weightKg });

    expect(result.value.gramsPerDay).toBeCloseTo(expected, 6);
  });

  it('informa qual regra e versão gerou o valor', () => {
    const result = proteinMinimumResistanceTrainingV1({ weightKg: 80 });

    expect(result.rule).toEqual({ id: 'protein-minimum-resistance-training', version: 1 });
    expect(result.warnings).toEqual([]);
  });

  it.each([0, -10, Number.NaN])('rejeita peso inválido (%s)', (weightKg) => {
    expect(() => proteinMinimumResistanceTrainingV1({ weightKg })).toThrow(RangeError);
  });
});
