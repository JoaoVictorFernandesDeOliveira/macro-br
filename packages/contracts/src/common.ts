import { z } from 'zod';

/** Data no formato AAAA-MM-DD (o dia no app vai de 00h às 24h). */
export const dateSchema = z.iso.date('Data inválida: use o formato AAAA-MM-DD');

export const sexSchema = z.enum(['male', 'female'], 'Sexo deve ser "male" ou "female"');
export type Sex = z.infer<typeof sexSchema>;

/** Valor com margem de erro: a média é a referência, mín e máx são a faixa. */
export const rangeSchema = z
  .strictObject({
    min: z.number(),
    avg: z.number(),
    max: z.number(),
  })
  .refine((r) => r.min <= r.avg && r.avg <= r.max, 'A faixa precisa ter mín ≤ média ≤ máx');
export type Range = z.infer<typeof rangeSchema>;

/** Qual regra e versão gerou um valor (ex.: bmr-mifflin-st-jeor, versão 1). */
export const ruleRefSchema = z.strictObject({
  id: z.string().min(1),
  version: z.int().positive(),
});
export type RuleRef = z.infer<typeof ruleRefSchema>;

/** Garante que uma lista não tem itens repetidos. */
export function hasNoDuplicates<T>(items: readonly T[]): boolean {
  return new Set(items).size === items.length;
}
