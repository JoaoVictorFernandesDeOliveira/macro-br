/**
 * A data de hoje (AAAA-MM-DD) no horário de Brasília.
 * O dia do app vai de 00h às 24h no horário do Brasil, não em UTC.
 */
export function todayInBrazil(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}
