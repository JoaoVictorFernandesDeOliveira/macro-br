import type { Range, RuleMeta, RuleResult, Sex, WarningCode } from '../../types.js';
import { assertPositive } from '../../validation.js';

/**
 * Taxa metabólica basal (TMB) pela equação de Mifflin-St Jeor.
 *
 * Homens:   10 × peso (kg) + 6,25 × altura (cm) − 5 × idade (anos) + 5
 * Mulheres: 10 × peso (kg) + 6,25 × altura (cm) − 5 × idade (anos) − 161
 *
 * O resultado é uma faixa de ±10% em volta do valor da equação, que é o erro típico
 * apontado pela revisão de Frankenfield et al. (2005).
 */
export const meta = {
  id: 'bmr-mifflin-st-jeor',
  version: 1,
  title: 'Taxa metabólica basal (Mifflin-St Jeor)',
  appliesTo:
    'Adultos saudáveis. A equação foi derivada de pessoas de 19 a 78 anos, com peso normal e com obesidade.',
  references: ['mifflin1990', 'frankenfield2005'],
} as const satisfies RuleMeta;

/** Faixa de idade da população do estudo original (Mifflin et al., 1990). */
export const STUDY_AGE_RANGE = { min: 19, max: 78 } as const;

/** Margem de erro aplicada em volta do valor da equação (±10%). */
export const ERROR_MARGIN = 0.1;

const SEX_CONSTANT: Record<Sex, number> = {
  male: 5,
  female: -161,
};

export interface BmrInput {
  readonly sex: Sex;
  readonly weightKg: number;
  readonly heightCm: number;
  readonly ageYears: number;
}

/** Calcula a TMB em kcal/dia, como faixa mín–média–máx. */
export function bmrMifflinStJeorV1(input: BmrInput): RuleResult<Range> {
  const { sex, weightKg, heightCm, ageYears } = input;

  assertPositive('weightKg', weightKg);
  assertPositive('heightCm', heightCm);
  assertPositive('ageYears', ageYears);

  const avg = 10 * weightKg + 6.25 * heightCm - 5 * ageYears + SEX_CONSTANT[sex];

  const warnings: WarningCode[] = [];
  if (ageYears < STUDY_AGE_RANGE.min || ageYears > STUDY_AGE_RANGE.max) {
    warnings.push('AGE_OUTSIDE_STUDY_POPULATION');
  }

  return {
    rule: { id: meta.id, version: meta.version },
    value: {
      min: avg * (1 - ERROR_MARGIN),
      avg,
      max: avg * (1 + ERROR_MARGIN),
    },
    warnings,
  };
}
