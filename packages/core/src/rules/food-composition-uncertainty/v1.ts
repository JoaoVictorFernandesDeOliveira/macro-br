import type { Range, RuleMeta, RuleResult } from '../../types.js';
import { assertNonNegative } from '../../validation.js';

/**
 * Margem de erro das calorias e da proteína calculadas pela tabela de alimentos.
 *
 * A tabela (TACO) dá um valor médio por 100 g. O alimento de verdade varia (safra,
 * marca, receita), então mesmo com a comida pesada o número não é exato.
 * Levine et al. (1987) compararam o cálculo pela tabela com a análise dos alimentos
 * e encontraram diferença de 9,1% na energia e 8,0% na proteína.
 * O app mostra os totais como faixa de ±10% em volta do valor da tabela.
 */
export const meta = {
  id: 'food-composition-uncertainty',
  version: 1,
  title: 'Margem de erro da tabela de alimentos',
  appliesTo:
    'Calorias e proteína de refeições calculadas pela tabela de alimentos, com a quantidade em gramas.',
  references: ['levine1987'],
} as const satisfies RuleMeta;

/** Margem de erro aplicada em volta do valor da tabela (±10%). */
export const ERROR_MARGIN = 0.1;

export interface FoodCompositionInput {
  /** Calorias pela tabela (kcal). */
  readonly kcal: number;
  /** Proteína pela tabela (g). */
  readonly proteinGrams: number;
}

export interface FoodCompositionRange {
  readonly kcal: Range;
  readonly proteinGrams: Range;
}

function range(avg: number): Range {
  return { min: avg * (1 - ERROR_MARGIN), avg, max: avg * (1 + ERROR_MARGIN) };
}

/** Transforma o valor da tabela em faixa mín–média–máx. */
export function foodCompositionUncertaintyV1(
  input: FoodCompositionInput,
): RuleResult<FoodCompositionRange> {
  assertNonNegative('kcal', input.kcal);
  assertNonNegative('proteinGrams', input.proteinGrams);

  return {
    rule: { id: meta.id, version: meta.version },
    value: { kcal: range(input.kcal), proteinGrams: range(input.proteinGrams) },
    warnings: [],
  };
}
