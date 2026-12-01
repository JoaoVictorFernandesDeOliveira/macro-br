import { describe, expect, it } from 'vitest';
import {
  measurementsEntrySchema,
  waterEntrySchema,
  weightEntrySchema,
  workoutEntrySchema,
} from './tracking.js';

describe('weightEntrySchema', () => {
  it('aceita uma pesagem em jejum', () => {
    expect(
      weightEntrySchema.safeParse({ date: '2026-12-01', weightKg: 79.4, fasting: true }).success,
    ).toBe(true);
  });

  it('rejeita peso fora da faixa', () => {
    expect(
      weightEntrySchema.safeParse({ date: '2026-12-01', weightKg: 10, fasting: true }).success,
    ).toBe(false);
  });
});

describe('measurementsEntrySchema', () => {
  it('aceita só a cintura', () => {
    expect(measurementsEntrySchema.safeParse({ date: '2026-12-01', waistCm: 90 }).success).toBe(
      true,
    );
  });

  it('rejeita registro sem nenhuma medida', () => {
    const result = measurementsEntrySchema.safeParse({ date: '2026-12-01' });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe('Informe pelo menos uma medida');
  });
});

describe('waterEntrySchema', () => {
  it('aceita um copo de 250 ml', () => {
    expect(waterEntrySchema.safeParse({ date: '2026-12-01', milliliters: 250 }).success).toBe(true);
  });

  it.each([0, 10, 5000, 250.5])('rejeita %s ml', (milliliters) => {
    expect(waterEntrySchema.safeParse({ date: '2026-12-01', milliliters }).success).toBe(false);
  });
});

describe('workoutEntrySchema', () => {
  it('aceita 60 minutos de musculação', () => {
    expect(
      workoutEntrySchema.safeParse({ date: '2026-12-01', type: 'resistance', minutes: 60 }).success,
    ).toBe(true);
  });

  it('rejeita tipo de treino desconhecido', () => {
    expect(
      workoutEntrySchema.safeParse({ date: '2026-12-01', type: 'yoga', minutes: 60 }).success,
    ).toBe(false);
  });
});
