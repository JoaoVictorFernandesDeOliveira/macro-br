/**
 * Converte a lista de opções de um enum do Zod para o formato que o pgEnum do
 * Drizzle exige (uma tupla com pelo menos um item).
 */
export function enumValues<T extends string>(options: readonly T[]): [T, ...T[]] {
  const [first, ...rest] = options;
  if (first === undefined) throw new Error('Um enum precisa de pelo menos um valor');
  return [first, ...rest];
}
