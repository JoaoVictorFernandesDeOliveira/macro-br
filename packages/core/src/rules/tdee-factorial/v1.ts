import type { Range, RuleMeta, RuleResult, WarningCode } from '../../types.js';
import { assertPositive } from '../../validation.js';

/**
 * Gasto energético diário (GET) pelo método fatorial.
 *
 * 1. Rotina sem os treinos: TMB × PAL. As faixas de PAL são as da FAO/OMS/UNU (2004),
 *    Tabela 5.3: sedentária 1,40–1,69; ativa 1,70–1,99; muito ativa 2,00–2,40.
 * 2. Treinos: gasto líquido pelo Compendium of Physical Activities 2024 (Herrmann et al.):
 *    (MET − 1) × peso (kg) × horas. Tira 1 MET porque o repouso já está na TMB.
 *    O total da semana é dividido por 7.
 *
 * Mínimo com mínimo e máximo com máximo: a faixa é larga de propósito, porque junta
 * a incerteza da TMB, do PAL e da intensidade do treino.
 */
export const meta = {
  id: 'tdee-factorial',
  version: 1,
  title: 'Gasto energético diário (TMB × atividade da rotina + treinos)',
  appliesTo: 'Adultos saudáveis. Os METs dos treinos foram medidos em adultos de 19 a 59 anos.',
  references: ['faoWhoUnu2004', 'herrmann2024'],
} as const satisfies RuleMeta;

export type DailyRoutine = 'mostly_sitting' | 'on_feet_part' | 'very_active';
export type TrainingType = 'resistance' | 'cardio' | 'sport';

function band(min: number, max: number): Range {
  return { min, avg: (min + max) / 2, max };
}

/**
 * PAL da rotina, sem contar os treinos (FAO/OMS/UNU, 2004, Tabela 5.3).
 * A média é o ponto do meio da faixa.
 */
export const PAL_BY_ROUTINE: Record<DailyRoutine, Range> = {
  /** Sedentária ou atividade leve: trabalho sentado, pouco movimento. */
  mostly_sitting: band(1.4, 1.69),
  /** Ativa ou moderadamente ativa: parte do dia em pé ou andando. */
  on_feet_part: band(1.7, 1.99),
  /** Muito ativa: trabalho pesado ou várias horas de esforço por dia. */
  very_active: band(2.0, 2.4),
};

/**
 * METs por tipo de treino (2024 Adult Compendium). A faixa vai do esforço moderado ao vigoroso;
 * a média é o ponto do meio.
 * - Musculação: 3,5 (02054, várias séries de 8–15 repetições) a 6,0 (02050, vigoroso).
 * - Cardio: 5,0 (02048, elíptico moderado) a 9,0 (02049, elíptico vigoroso).
 * - Esporte: 3,0 (15720, vôlei recreativo) a 9,5 (15605, futebol competitivo).
 */
export const MET_BY_TRAINING: Record<TrainingType, Range> = {
  resistance: band(3.5, 6.0),
  cardio: band(5.0, 9.0),
  sport: band(3.0, 9.5),
};

/** Idade máxima da população do Compendium 2024 para adultos. */
export const COMPENDIUM_MAX_AGE = 59;

export interface TdeeTraining {
  readonly type: TrainingType;
  readonly timesPerWeek: number;
  readonly avgMinutes: number;
}

export interface TdeeInput {
  /** TMB já calculada, com a faixa (ex.: bmr-mifflin-st-jeor@v1). */
  readonly bmr: Range;
  readonly weightKg: number;
  readonly ageYears: number;
  readonly dailyRoutine: DailyRoutine;
  readonly trainings: readonly TdeeTraining[];
}

export interface TdeeResult {
  /** Gasto total do dia, em kcal. */
  readonly total: Range;
  /** Rotina sem os treinos (TMB × PAL), em kcal. */
  readonly routine: Range;
  /** Média diária dos treinos da semana, em kcal. */
  readonly training: Range;
}

/** Gasto líquido (acima do repouso) de um treino, em kcal por dia, na média da semana. */
function trainingKcalPerDay(met: number, weightKg: number, t: TdeeTraining): number {
  const hoursPerWeek = (t.timesPerWeek * t.avgMinutes) / 60;
  return ((met - 1) * weightKg * hoursPerWeek) / 7;
}

/** Calcula o gasto energético diário em kcal, como faixa mín–média–máx. */
export function tdeeFactorialV1(input: TdeeInput): RuleResult<TdeeResult> {
  const { bmr, weightKg, ageYears, dailyRoutine, trainings } = input;
  assertPositive('bmr.min', bmr.min);
  assertPositive('weightKg', weightKg);
  assertPositive('ageYears', ageYears);
  for (const t of trainings) {
    assertPositive('timesPerWeek', t.timesPerWeek);
    assertPositive('avgMinutes', t.avgMinutes);
  }

  const pal = PAL_BY_ROUTINE[dailyRoutine];
  const routine: Range = {
    min: bmr.min * pal.min,
    avg: bmr.avg * pal.avg,
    max: bmr.max * pal.max,
  };

  const sum = (pick: (r: Range) => number) =>
    trainings.reduce(
      (total, t) => total + trainingKcalPerDay(pick(MET_BY_TRAINING[t.type]), weightKg, t),
      0,
    );
  const training: Range = {
    min: sum((r) => r.min),
    avg: sum((r) => r.avg),
    max: sum((r) => r.max),
  };

  const warnings: WarningCode[] = [];
  if (trainings.length > 0 && ageYears > COMPENDIUM_MAX_AGE) {
    warnings.push('AGE_OUTSIDE_STUDY_POPULATION');
  }

  return {
    rule: { id: meta.id, version: meta.version },
    value: {
      total: {
        min: routine.min + training.min,
        avg: routine.avg + training.avg,
        max: routine.max + training.max,
      },
      routine,
      training,
    },
    warnings,
  };
}
