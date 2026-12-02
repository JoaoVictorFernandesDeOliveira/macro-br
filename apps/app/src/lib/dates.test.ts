import { describe, expect, it } from 'vitest';
import { formatToday } from './dates';

describe('formatToday', () => {
  it('mostra o dia da semana e a data em português, no horário de Brasília', () => {
    expect(formatToday(new Date('2026-12-02T15:00:00Z'))).toBe('Quarta-feira, 2 de dezembro');
  });

  it('às 1h de 3/12 em UTC ainda é dia 2 no Brasil', () => {
    expect(formatToday(new Date('2026-12-03T01:00:00Z'))).toBe('Quarta-feira, 2 de dezembro');
  });
});
