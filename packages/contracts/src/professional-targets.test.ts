import { describe, expect, it } from 'vitest';
import { professionalTargetsSchema } from './professional-targets.js';

describe('professionalTargetsSchema', () => {
  it('aceita metas completas definidas pelo nutricionista', () => {
    const result = professionalTargetsSchema.safeParse({
      setBy: 'nutritionist',
      kcalPerDay: 1900,
      proteinGramsPerDay: 70,
      waterLitersPerDay: 2,
      showCalories: true,
    });

    expect(result.success).toBe(true);
  });

  it('aceita metas vazias ("pular as metas por enquanto")', () => {
    expect(
      professionalTargetsSchema.safeParse({ setBy: 'doctor', showCalories: false }).success,
    ).toBe(true);
  });

  it.each([
    ['calorias baixas demais', { kcalPerDay: 300 }],
    ['proteína negativa', { proteinGramsPerDay: -5 }],
    ['água demais', { waterLitersPerDay: 15 }],
    ['quem definiu desconhecido', { setBy: 'coach' }],
  ])('rejeita %s', (_nome, override) => {
    const base = { setBy: 'nutritionist', showCalories: true };

    expect(professionalTargetsSchema.safeParse({ ...base, ...override }).success).toBe(false);
  });
});
