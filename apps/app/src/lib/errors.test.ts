import { describe, expect, it } from 'vitest';
import { ApiError } from './api';
import { errorMessage } from './errors';

describe('errorMessage', () => {
  it.each([
    [
      new ApiError(401, 'INVALID_EMAIL_OR_PASSWORD', 'Invalid email or password'),
      'E-mail ou senha incorretos.',
    ],
    [
      new ApiError(409, 'email_ja_cadastrado', 'Erro 409'),
      'Já existe uma conta com esse e-mail. Tente entrar.',
    ],
    [new ApiError(400, 'dados_invalidos', 'E-mail inválido'), 'E-mail inválido'],
    [
      new ApiError(429, 'TOO_MANY_REQUESTS', 'x'),
      'Muitas tentativas seguidas. Espere um pouco e tente de novo.',
    ],
    [new ApiError(500, 'erro', 'x'), 'O servidor teve um problema. Tente de novo em instantes.'],
    [
      new TypeError('Failed to fetch'),
      'Não foi possível falar com o servidor. Confira sua internet.',
    ],
    [new Error('qualquer'), 'Algo deu errado. Tente de novo.'],
  ])('%s', (error, expected) => {
    expect(errorMessage(error)).toBe(expected);
  });
});
