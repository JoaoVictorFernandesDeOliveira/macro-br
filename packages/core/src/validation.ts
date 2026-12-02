/** Garante que o número é finito e maior que zero. Lança RangeError com o nome do campo. */
export function assertPositive(field: string, value: number): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${field} deve ser um número maior que zero (recebido: ${value})`);
  }
}

/** Garante que o número é finito e maior ou igual a zero. Lança RangeError com o nome do campo. */
export function assertNonNegative(field: string, value: number): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${field} deve ser um número maior ou igual a zero (recebido: ${value})`);
  }
}
