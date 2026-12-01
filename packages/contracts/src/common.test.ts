import { describe, expect, it } from 'vitest';
import { dateSchema, rangeSchema, ruleRefSchema } from './common.js';

describe('rangeSchema', () => {
  it('aceita a faixa da TMB de exemplo (1602 ≤ 1780 ≤ 1958)', () => {
    expect(rangeSchema.safeParse({ min: 1602, avg: 1780, max: 1958 }).success).toBe(true);
  });

  it('rejeita média fora da faixa', () => {
    expect(rangeSchema.safeParse({ min: 1602, avg: 2000, max: 1958 }).success).toBe(false);
  });
});

describe('ruleRefSchema', () => {
  it('aceita id e versão de uma regra do packages/core', () => {
    expect(ruleRefSchema.safeParse({ id: 'bmr-mifflin-st-jeor', version: 1 }).success).toBe(true);
  });

  it('rejeita versão zero', () => {
    expect(ruleRefSchema.safeParse({ id: 'bmr-mifflin-st-jeor', version: 0 }).success).toBe(false);
  });
});

describe('dateSchema', () => {
  it.each(['2026-12-01', '2027-02-28'])('aceita %s', (date) => {
    expect(dateSchema.safeParse(date).success).toBe(true);
  });

  it.each(['01/12/2026', '2026-13-01', '2026-02-30', ''])('rejeita %s', (date) => {
    expect(dateSchema.safeParse(date).success).toBe(false);
  });
});
