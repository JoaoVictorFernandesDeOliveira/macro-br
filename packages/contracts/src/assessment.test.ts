import { describe, expect, it } from 'vitest';
import {
  assessmentSchema,
  hidesCaloriesByDefault,
  requiresMonitoringMode,
  type Assessment,
} from './assessment.js';

/** A mesma pessoa de exemplo das telas e dos testes do packages/core. */
const exemplo: Assessment = {
  sex: 'male',
  ageYears: 30,
  weightKg: 80,
  heightCm: 180,
  goal: 'lose_fat',
  dailyRoutine: 'mostly_sitting',
  trainings: [{ type: 'resistance', timesPerWeek: 4, avgMinutes: 60 }],
  healthConditions: [],
};

describe('assessmentSchema', () => {
  it('aceita a avaliação de exemplo', () => {
    expect(assessmentSchema.parse(exemplo)).toEqual(exemplo);
  });

  it('aceita vários tipos de treino com frequências diferentes (7x, 5x, 3x)', () => {
    const result = assessmentSchema.safeParse({
      ...exemplo,
      trainings: [
        { type: 'resistance', timesPerWeek: 7, avgMinutes: 60 },
        { type: 'cardio', timesPerWeek: 5, avgMinutes: 30 },
        { type: 'sport', timesPerWeek: 3, avgMinutes: 60 },
      ],
    });

    expect(result.success).toBe(true);
  });

  it('aceita "não treino no momento" (lista vazia)', () => {
    expect(assessmentSchema.safeParse({ ...exemplo, trainings: [] }).success).toBe(true);
  });

  it('aceita os campos opcionais de composição corporal', () => {
    const result = assessmentSchema.safeParse({ ...exemplo, bodyFatPercent: 22, waistCm: 90 });

    expect(result.success).toBe(true);
  });

  it('rejeita o mesmo tipo de treino duas vezes', () => {
    const result = assessmentSchema.safeParse({
      ...exemplo,
      trainings: [
        { type: 'cardio', timesPerWeek: 2, avgMinutes: 30 },
        { type: 'cardio', timesPerWeek: 3, avgMinutes: 45 },
      ],
    });

    expect(result.success).toBe(false);
  });

  it('rejeita menores de 18 anos', () => {
    const result = assessmentSchema.safeParse({ ...exemplo, ageYears: 17 });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe('O MacroBR é para maiores de 18 anos');
  });

  it.each([
    ['peso', { weightKg: 0 }],
    ['altura', { heightCm: 300 }],
    ['idade fracionada', { ageYears: 30.5 }],
    ['objetivo desconhecido', { goal: 'emagrecer_rapido' }],
    [
      'treinos demais na semana',
      { trainings: [{ type: 'cardio', timesPerWeek: 15, avgMinutes: 30 }] },
    ],
    ['treino curto demais', { trainings: [{ type: 'cardio', timesPerWeek: 3, avgMinutes: 5 }] }],
    ['condição repetida', { healthConditions: ['diabetes', 'diabetes'] }],
    ['campo desconhecido', { senha: '123' }],
  ])('rejeita %s', (_nome, override) => {
    expect(assessmentSchema.safeParse({ ...exemplo, ...override }).success).toBe(false);
  });
});

describe('modo acompanhamento', () => {
  it('sem condições de saúde, o app calcula as metas', () => {
    expect(requiresMonitoringMode({ healthConditions: [] })).toBe(false);
  });

  it('qualquer condição ativa o modo acompanhamento', () => {
    expect(requiresMonitoringMode({ healthConditions: ['diabetes'] })).toBe(true);
    expect(requiresMonitoringMode({ healthConditions: ['kidney_disease'] })).toBe(true);
  });

  it('esconde as calorias por padrão só com histórico de transtorno alimentar', () => {
    expect(hidesCaloriesByDefault({ healthConditions: ['diabetes'] })).toBe(false);
    expect(hidesCaloriesByDefault({ healthConditions: ['eating_disorder_history'] })).toBe(true);
  });
});
