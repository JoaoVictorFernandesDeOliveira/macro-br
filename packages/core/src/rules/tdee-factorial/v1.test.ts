import { describe, expect, it } from 'vitest';
import { bmrMifflinStJeorV1 } from '../bmr-mifflin-st-jeor/v1.js';
import { tdeeFactorialV1, type TdeeInput } from './v1.js';

/** Pessoa de exemplo: homem, 80 kg, 180 cm, 30 anos → TMB 1602–1780–1958 kcal. */
const bmr = bmrMifflinStJeorV1({ sex: 'male', weightKg: 80, heightCm: 180, ageYears: 30 }).value;

const base: TdeeInput = {
  bmr,
  weightKg: 80,
  ageYears: 30,
  dailyRoutine: 'mostly_sitting',
  trainings: [],
};

describe('tdee-factorial@v1', () => {
  it('rotina sentada, sem treino: TMB × PAL 1,40–1,545–1,69', () => {
    const { value } = tdeeFactorialV1(base);

    expect(value.routine.min).toBeCloseTo(1602 * 1.4, 6); // 2242,8
    expect(value.routine.avg).toBeCloseTo(1780 * 1.545, 6); // 2750,1
    expect(value.routine.max).toBeCloseTo(1958 * 1.69, 6); // 3309,02
    expect(value.training).toEqual({ min: 0, avg: 0, max: 0 });
    expect(value.total).toEqual(value.routine);
  });

  it.each([
    ['on_feet_part', 1.7, 1.845, 1.99],
    ['very_active', 2.0, 2.2, 2.4],
  ] as const)('rotina %s usa PAL %s–%s–%s', (dailyRoutine, min, avg, max) => {
    const { value } = tdeeFactorialV1({ ...base, dailyRoutine });

    expect(value.routine.min).toBeCloseTo(1602 * min, 6);
    expect(value.routine.avg).toBeCloseTo(1780 * avg, 6);
    expect(value.routine.max).toBeCloseTo(1958 * max, 6);
  });

  it('musculação 4x de 60 min: (MET − 1) × 80 kg × 4 h ÷ 7 dias', () => {
    const { value } = tdeeFactorialV1({
      ...base,
      trainings: [{ type: 'resistance', timesPerWeek: 4, avgMinutes: 60 }],
    });

    // MET 3,5 / 4,75 / 6,0 → líquido 2,5 / 3,75 / 5,0
    expect(value.training.min).toBeCloseTo((2.5 * 80 * 4) / 7, 6); // 114,29
    expect(value.training.avg).toBeCloseTo((3.75 * 80 * 4) / 7, 6); // 171,43
    expect(value.training.max).toBeCloseTo((5 * 80 * 4) / 7, 6); // 228,57
    expect(value.total.min).toBeCloseTo(2242.8 + 800 / 7, 6); // ≈ 2357
    expect(value.total.avg).toBeCloseTo(2750.1 + 1200 / 7, 6); // ≈ 2922
    expect(value.total.max).toBeCloseTo(3309.02 + 1600 / 7, 6); // ≈ 3538
  });

  it('soma mais de um tipo de treino', () => {
    const { value } = tdeeFactorialV1({
      ...base,
      trainings: [
        { type: 'resistance', timesPerWeek: 3, avgMinutes: 60 },
        { type: 'cardio', timesPerWeek: 2, avgMinutes: 30 },
      ],
    });

    // musculação 3 h × 3,75 + cardio 1 h × 6,0 (MET 7,0 − 1), × 80 kg ÷ 7
    expect(value.training.avg).toBeCloseTo(((3 * 3.75 + 1 * 6) * 80) / 7, 6);
  });

  it('avisa quando treina e tem mais de 59 anos (fora da população do Compendium)', () => {
    const treino = [{ type: 'cardio' as const, timesPerWeek: 3, avgMinutes: 40 }];

    expect(tdeeFactorialV1({ ...base, ageYears: 60, trainings: treino }).warnings).toEqual([
      'AGE_OUTSIDE_STUDY_POPULATION',
    ]);
    expect(tdeeFactorialV1({ ...base, ageYears: 59, trainings: treino }).warnings).toEqual([]);
    expect(tdeeFactorialV1({ ...base, ageYears: 70 }).warnings).toEqual([]);
  });

  it('informa qual regra e versão gerou o valor', () => {
    expect(tdeeFactorialV1(base).rule).toEqual({ id: 'tdee-factorial', version: 1 });
  });

  it.each([
    ['peso zero', { ...base, weightKg: 0 }],
    ['TMB inválida', { ...base, bmr: { min: 0, avg: 0, max: 0 } }],
    [
      'treino sem duração',
      { ...base, trainings: [{ type: 'sport' as const, timesPerWeek: 2, avgMinutes: 0 }] },
    ],
  ])('rejeita %s', (_, input) => {
    expect(() => tdeeFactorialV1(input)).toThrow(RangeError);
  });
});
