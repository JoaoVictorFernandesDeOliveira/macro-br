import { describe, expect, it } from 'vitest';
import { references } from '../referencias.js';
import { RULES } from './index.js';

describe('registro de regras', () => {
  it('toda regra tem pelo menos uma fonte', () => {
    for (const rule of RULES) {
      expect(rule.references.length, `${rule.id}@v${rule.version}`).toBeGreaterThan(0);
    }
  });

  it('toda fonte usada por uma regra está cadastrada em referencias.ts', () => {
    for (const rule of RULES) {
      for (const refId of rule.references) {
        expect(references, `${rule.id}@v${rule.version} → ${refId}`).toHaveProperty(refId);
      }
    }
  });

  it('não existem duas regras com o mesmo id e versão', () => {
    const keys = RULES.map((rule) => `${rule.id}@v${rule.version}`);

    expect(new Set(keys).size).toBe(keys.length);
  });
});
