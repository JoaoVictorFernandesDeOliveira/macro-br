import type { RuleMeta, RuleResult } from '../../types.js';
import { assertPositive } from '../../validation.js';

/**
 * Proteína mínima diária para quem faz musculação.
 *
 * Morton et al. (2018) mostraram que, acima de ~1,62 g/kg/dia de proteína total,
 * não houve ganho adicional de massa livre de gordura com o treino de força.
 * O app usa 1,6 g/kg/dia como mínimo.
 */
export const meta = {
  id: 'protein-minimum-resistance-training',
  version: 1,
  title: 'Proteína mínima para quem faz musculação',
  appliesTo: 'Adultos saudáveis que fazem treino de força (musculação).',
  references: ['morton2018'],
} as const satisfies RuleMeta;

/** Proteína mínima em gramas por kg de peso corporal por dia. */
export const MIN_GRAMS_PER_KG = 1.6;

export interface ProteinMinimumInput {
  readonly weightKg: number;
}

export interface ProteinMinimum {
  readonly gramsPerKg: number;
  readonly gramsPerDay: number;
}

/** Calcula a proteína mínima em g/dia a partir do peso. */
export function proteinMinimumResistanceTrainingV1(
  input: ProteinMinimumInput,
): RuleResult<ProteinMinimum> {
  assertPositive('weightKg', input.weightKg);

  return {
    rule: { id: meta.id, version: meta.version },
    value: {
      gramsPerKg: MIN_GRAMS_PER_KG,
      gramsPerDay: MIN_GRAMS_PER_KG * input.weightKg,
    },
    warnings: [],
  };
}
