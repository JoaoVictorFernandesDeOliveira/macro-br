import { CURRENT_TERMS_VERSION, signupSchema } from '@macro-br/contracts';
import { describe, expect, it } from 'vitest';
import { fieldErrors } from './validation';

describe('fieldErrors', () => {
  it('devolve uma mensagem por campo, com o caminho do campo', () => {
    const { errors } = fieldErrors(signupSchema, {
      name: '',
      email: 'joao',
      password: '123',
      consent: {
        termsVersion: CURRENT_TERMS_VERSION,
        acceptedTerms: false,
        acceptedHealthData: false,
      },
    });

    expect(errors).toEqual({
      email: 'E-mail inválido',
      password: 'A senha precisa ter pelo menos 8 caracteres',
      'consent.acceptedTerms': 'É preciso aceitar os Termos de Uso e a Política de Privacidade',
      'consent.acceptedHealthData':
        'É preciso autorizar o uso dos dados de saúde para calcular as metas',
    });
  });

  it('dados válidos voltam sem erros', () => {
    const { data, errors } = fieldErrors(signupSchema, {
      email: 'joao@macrobr.dev',
      password: 'senha-forte-123',
      consent: {
        termsVersion: CURRENT_TERMS_VERSION,
        acceptedTerms: true,
        acceptedHealthData: true,
      },
    });

    expect(errors).toBeNull();
    expect(data?.name).toBe('');
  });
});
