/** "terça-feira, 2 de dezembro" no horário de Brasília, como no topo da tela Hoje. */
export function formatToday(now: Date = new Date()): string {
  const text = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(now);
  return text.charAt(0).toUpperCase() + text.slice(1);
}
