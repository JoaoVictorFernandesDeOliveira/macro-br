import type { z } from 'zod';

/**
 * Valida com um schema do packages/contracts (as mesmas regras da API) e devolve
 * a primeira mensagem de erro de cada campo, para mostrar embaixo de cada campo.
 */
export function fieldErrors<S extends z.ZodType>(
  schema: S,
  input: unknown,
): { data: z.infer<S>; errors: null } | { data: null; errors: Record<string, string> } {
  const result = schema.safeParse(input);
  if (result.success) return { data: result.data, errors: null };

  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = issue.path.join('.');
    errors[key] ??= issue.message;
  }
  return { data: null, errors };
}
