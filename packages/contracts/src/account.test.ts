import { describe, expect, it } from 'vitest';
import { CURRENT_TERMS_VERSION, loginSchema, signupSchema } from './account.js';

const consent = {
  termsVersion: CURRENT_TERMS_VERSION,
  acceptedTerms: true,
  acceptedHealthData: true,
};
const valido = { name: 'João', email: 'joao@macrobr.dev', password: 'senha-forte-123', consent };

describe('signupSchema', () => {
  it('aceita um cadastro completo e tira espaços do nome', () => {
    expect(signupSchema.parse({ ...valido, name: '  João  ' }).name).toBe('João');
  });

  it('nome é opcional', () => {
    const semNome = { email: valido.email, password: valido.password, consent };
    expect(signupSchema.parse(semNome).name).toBe('');
  });

  it.each([
    ['e-mail inválido', { ...valido, email: 'joao' }, 'E-mail inválido'],
    ['senha curta', { ...valido, password: '1234567' }, 'pelo menos 8 caracteres'],
    [
      'sem aceitar os dados de saúde',
      { ...valido, consent: { ...consent, acceptedHealthData: false } },
      'dados de saúde',
    ],
  ])('recusa %s', (_, input, mensagem) => {
    const result = signupSchema.safeParse(input);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toContain(mensagem);
  });
});

describe('loginSchema', () => {
  it('pede e-mail válido e senha', () => {
    expect(loginSchema.safeParse({ email: 'joao@macrobr.dev', password: 'x' }).success).toBe(true);
    expect(loginSchema.safeParse({ email: 'joao@macrobr.dev', password: '' }).success).toBe(false);
  });
});
