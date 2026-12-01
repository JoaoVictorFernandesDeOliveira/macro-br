import { describe, expect, it } from 'vitest';
import { bmrMifflinStJeorV1, meta } from './v1.js';

describe('bmr-mifflin-st-jeor@v1', () => {
  it('calcula a TMB de um homem (conferido à mão)', () => {
    // 10 × 80 + 6,25 × 180 − 5 × 30 + 5 = 800 + 1125 − 150 + 5 = 1780
    const result = bmrMifflinStJeorV1({ sex: 'male', weightKg: 80, heightCm: 180, ageYears: 30 });

    expect(result.value.avg).toBeCloseTo(1780, 6);
  });

  it('calcula a TMB de uma mulher (conferido à mão)', () => {
    // 10 × 60 + 6,25 × 165 − 5 × 25 − 161 = 600 + 1031,25 − 125 − 161 = 1345,25
    const result = bmrMifflinStJeorV1({
      sex: 'female',
      weightKg: 60,
      heightCm: 165,
      ageYears: 25,
    });

    expect(result.value.avg).toBeCloseTo(1345.25, 6);
  });

  it('devolve faixa de ±10% em volta da média', () => {
    const result = bmrMifflinStJeorV1({ sex: 'male', weightKg: 80, heightCm: 180, ageYears: 30 });

    expect(result.value.min).toBeCloseTo(1602, 6);
    expect(result.value.max).toBeCloseTo(1958, 6);
  });

  it('informa qual regra e versão gerou o valor', () => {
    const result = bmrMifflinStJeorV1({ sex: 'male', weightKg: 80, heightCm: 180, ageYears: 30 });

    expect(result.rule).toEqual({ id: 'bmr-mifflin-st-jeor', version: 1 });
    expect(result.rule).toEqual({ id: meta.id, version: meta.version });
  });

  it('não gera aviso dentro da faixa de idade do estudo (19 a 78 anos)', () => {
    const base = { sex: 'female', weightKg: 60, heightCm: 165 } as const;

    expect(bmrMifflinStJeorV1({ ...base, ageYears: 19 }).warnings).toEqual([]);
    expect(bmrMifflinStJeorV1({ ...base, ageYears: 78 }).warnings).toEqual([]);
  });

  it('avisa quando a idade está fora da população do estudo', () => {
    const base = { sex: 'female', weightKg: 60, heightCm: 165 } as const;

    expect(bmrMifflinStJeorV1({ ...base, ageYears: 18 }).warnings).toEqual([
      'AGE_OUTSIDE_STUDY_POPULATION',
    ]);
    expect(bmrMifflinStJeorV1({ ...base, ageYears: 79 }).warnings).toEqual([
      'AGE_OUTSIDE_STUDY_POPULATION',
    ]);
  });

  it.each([
    ['weightKg', { weightKg: 0 }],
    ['weightKg', { weightKg: -70 }],
    ['heightCm', { heightCm: Number.NaN }],
    ['ageYears', { ageYears: Number.POSITIVE_INFINITY }],
  ])('rejeita %s inválido', (field, override) => {
    const input = { sex: 'male', weightKg: 80, heightCm: 180, ageYears: 30, ...override } as const;

    expect(() => bmrMifflinStJeorV1(input)).toThrow(RangeError);
    expect(() => bmrMifflinStJeorV1(input)).toThrow(field);
  });
});
