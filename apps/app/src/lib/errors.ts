import { ApiError } from './api';

/** Mensagens em português para os códigos de erro da API e do login. */
const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: 'E-mail ou senha incorretos.',
  email_ja_cadastrado: 'Já existe uma conta com esse e-mail. Tente entrar.',
  nao_autenticado: 'Sua sessão terminou. Entre de novo.',
};

/** Transforma qualquer erro numa frase que dá para mostrar na tela. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 429) return 'Muitas tentativas seguidas. Espere um pouco e tente de novo.';
    if (error.status >= 500) return 'O servidor teve um problema. Tente de novo em instantes.';
    return MESSAGES[error.code] ?? error.message;
  }
  /* fetch lança TypeError quando não consegue nem chegar ao servidor. */
  if (error instanceof TypeError) {
    return 'Não foi possível falar com o servidor. Confira sua internet.';
  }
  return 'Algo deu errado. Tente de novo.';
}
