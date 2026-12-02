import type { RuleMeta } from '../types.js';
import { meta as bmrMifflinStJeorV1Meta } from './bmr-mifflin-st-jeor/v1.js';
import { meta as calorieTargetByGoalV1Meta } from './calorie-target-by-goal/v1.js';
import { meta as foodCompositionUncertaintyV1Meta } from './food-composition-uncertainty/v1.js';
import { meta as proteinMinimumResistanceTrainingV1Meta } from './protein-minimum-resistance-training/v1.js';
import { meta as tdeeFactorialV1Meta } from './tdee-factorial/v1.js';

export { bmrMifflinStJeorV1, type BmrInput } from './bmr-mifflin-st-jeor/v1.js';
export {
  calorieTargetByGoalV1,
  KCAL_PER_KG,
  kgFromEnergyBalance,
  type CalorieTarget,
  type CalorieTargetInput,
  type Goal,
} from './calorie-target-by-goal/v1.js';
export {
  foodCompositionUncertaintyV1,
  type FoodCompositionInput,
  type FoodCompositionRange,
} from './food-composition-uncertainty/v1.js';
export {
  proteinMinimumResistanceTrainingV1,
  type ProteinMinimum,
  type ProteinMinimumInput,
} from './protein-minimum-resistance-training/v1.js';

export {
  COMPENDIUM_MAX_AGE,
  MET_BY_TRAINING,
  PAL_BY_ROUTINE,
  tdeeFactorialV1,
  type DailyRoutine,
  type TdeeInput,
  type TdeeResult,
  type TdeeTraining,
  type TrainingType,
} from './tdee-factorial/v1.js';

/**
 * Todas as regras e versões existentes. Versões antigas nunca saem daqui:
 * o banco guarda qual versão gerou cada meta, e o histórico depende disso.
 */
export const RULES: readonly RuleMeta[] = [
  bmrMifflinStJeorV1Meta,
  proteinMinimumResistanceTrainingV1Meta,
  foodCompositionUncertaintyV1Meta,
  tdeeFactorialV1Meta,
  calorieTargetByGoalV1Meta,
];
