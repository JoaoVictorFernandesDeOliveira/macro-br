import { describe, expect, it } from 'vitest';
import { todayInBrazil } from './today.js';

describe('todayInBrazil', () => {
  it('usa o horário de Brasília, não o UTC', () => {
    // 01/12/2026 às 01h00 UTC ainda é 30/11/2026 às 22h00 em Brasília.
    expect(todayInBrazil(new Date('2026-12-01T01:00:00Z'))).toBe('2026-11-30');
    expect(todayInBrazil(new Date('2026-12-01T15:00:00Z'))).toBe('2026-12-01');
  });
});
