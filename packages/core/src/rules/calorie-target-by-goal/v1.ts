import type { Range, RuleMeta, RuleResult } from '../../types.js';
import { assertPositive } from '../../validation.js';

/**
 * Meta de calorias por objetivo, a partir do gasto do dia (GET).
 *
 * - Perder gordura: déficit para perder 0,5 a 1% do peso por semana (Helms et al., 2014),
 *   convertido em kcal com ~7.700 kcal por kg (Hall, 2008).
 * - Ganhar massa: superávit de 10 a 20% acima do gasto (Iraki et al., 2019).
 * - Recomposição: do gasto até 250 kcal abaixo dele (Vargas-Molina et al., 2026).
 * - Manter: o próprio gasto.
 *
 * A faixa aqui é a margem que o estudo recomenda (ex.: perder mais devagar ou mais rápido),
 * sempre em volta do gasto médio. A incerteza do gasto aparece no saldo do dia.
 */
export const meta = {
  id: 'calorie-target-by-goal',
  version: 1,
  title: 'Meta de calorias por objetivo',
  appliesTo:
    'Adultos saudáveis. Os estudos de ritmo e superávit foram feitos com quem faz musculação.',
  references: ['helms2014', 'hall2008', 'iraki2019', 'vargasMolina2026'],
} as const satisfies RuleMeta;

export type Goal = 'lose_fat' | 'gain_muscle' | 'recomposition' | 'maintain';

/** Energia de 1 kg de peso perdido ou ganho (regra clássica, ver Hall, 2008). */
export const KCAL_PER_KG = 7700;

/** Perda por semana, em % do peso (Helms et al., 2014). */
export const WEEKLY_LOSS_PERCENT = { min: 0.5, avg: 0.75, max: 1.0 } as const;

/** Superávit sobre o gasto, em % (Iraki et al., 2019). */
export const SURPLUS_PERCENT = { min: 10, avg: 15, max: 20 } as const;

/** Déficit moderado testado na recomposição (Vargas-Molina et al., 2026). */
export const RECOMPOSITION_DEFICIT_KCAL = 250;

export interface CalorieTargetInput {
  /** Gasto do dia, já calculado (ex.: tdee-factorial@v1). */
  readonly energyExpenditure: Range;
  readonly weightKg: number;
  readonly goal: Goal;
}

export interface CalorieTarget {
  /** Quanto comer por dia, em kcal. */
  readonly kcal: Range;
  /** Perda de peso esperada por semana, em kg. Só para quem quer perder gordura. */
  readonly weeklyLossKg: Range | null;
}

/** Déficit diário (kcal) para perder `percent`% do peso por semana. */
function dailyDeficit(weightKg: number, percent: number): number {
  return ((percent / 100) * weightKg * KCAL_PER_KG) / 7;
}

/** Calcula a meta de calorias do dia, em kcal, como faixa mín–média–máx. */
export function calorieTargetByGoalV1(input: CalorieTargetInput): RuleResult<CalorieTarget> {
  const { energyExpenditure, weightKg, goal } = input;
  assertPositive('energyExpenditure.avg', energyExpenditure.avg);
  assertPositive('weightKg', weightKg);
  const get = energyExpenditure.avg;

  const value = ((): CalorieTarget => {
    switch (goal) {
      case 'lose_fat':
        return {
          /* Comer menos = perder mais rápido: o mínimo da meta usa o ritmo de 1%. */
          kcal: {
            min: get - dailyDeficit(weightKg, WEEKLY_LOSS_PERCENT.max),
            avg: get - dailyDeficit(weightKg, WEEKLY_LOSS_PERCENT.avg),
            max: get - dailyDeficit(weightKg, WEEKLY_LOSS_PERCENT.min),
          },
          weeklyLossKg: {
            min: (WEEKLY_LOSS_PERCENT.min / 100) * weightKg,
            avg: (WEEKLY_LOSS_PERCENT.avg / 100) * weightKg,
            max: (WEEKLY_LOSS_PERCENT.max / 100) * weightKg,
          },
        };
      case 'gain_muscle':
        return {
          kcal: {
            min: get * (1 + SURPLUS_PERCENT.min / 100),
            avg: get * (1 + SURPLUS_PERCENT.avg / 100),
            max: get * (1 + SURPLUS_PERCENT.max / 100),
          },
          weeklyLossKg: null,
        };
      case 'recomposition':
        return {
          kcal: {
            min: get - RECOMPOSITION_DEFICIT_KCAL,
            avg: get - RECOMPOSITION_DEFICIT_KCAL / 2,
            max: get,
          },
          weeklyLossKg: null,
        };
      case 'maintain':
        return { kcal: { min: get, avg: get, max: get }, weeklyLossKg: null };
    }
  })();

  return { rule: { id: meta.id, version: meta.version }, value, warnings: [] };
}

/** Peso (kg) que corresponde a um saldo de energia (kcal), pela regra clássica de ~7.700 kcal/kg. */
export function kgFromEnergyBalance(kcal: number): number {
  return kcal / KCAL_PER_KG;
}
