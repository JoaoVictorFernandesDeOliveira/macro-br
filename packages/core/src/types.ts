import type { ReferenceId } from './referencias.js';

export type Sex = 'male' | 'female';

/** Valor com margem de erro: o app usa a média como referência e mostra mín e máx sombreados. */
export interface Range {
  readonly min: number;
  readonly avg: number;
  readonly max: number;
}

/**
 * Avisos que uma regra pode devolver. São códigos, e não textos, para a interface
 * decidir como mostrar (e traduzir) cada um.
 */
export type WarningCode =
  /** A pessoa está fora da faixa de idade da população usada no estudo. */
  'AGE_OUTSIDE_STUDY_POPULATION';

/** Identifica uma regra e a versão dela. Fica salvo no banco junto com cada meta calculada. */
export interface RuleRef {
  readonly id: string;
  readonly version: number;
}

/** Descrição de uma regra: o que calcula, para quem vale e quais estudos a sustentam. */
export interface RuleMeta extends RuleRef {
  readonly title: string;
  readonly appliesTo: string;
  readonly references: readonly ReferenceId[];
}

/** Resultado de qualquer regra: o valor, qual regra e versão o gerou, e os avisos. */
export interface RuleResult<T> {
  readonly rule: RuleRef;
  readonly value: T;
  readonly warnings: readonly WarningCode[];
}
