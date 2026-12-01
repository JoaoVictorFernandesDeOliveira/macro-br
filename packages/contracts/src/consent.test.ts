import { describe, expect, it } from 'vitest';
import { consentSchema } from './consent.js';

const valido = { termsVersion: '2026-12-01', acceptedTerms: true, acceptedHealthData: true };

describe('consentSchema (LGPD)', () => {
  it('aceita os dois consentimentos marcados', () => {
    expect(consentSchema.safeParse(valido).success).toBe(true);
  });

  it('rejeita sem aceitar os termos', () => {
    const result = consentSchema.safeParse({ ...valido, acceptedTerms: false });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe(
      'É preciso aceitar os Termos de Uso e a Política de Privacidade',
    );
  });

  it('rejeita sem autorizar os dados de saúde', () => {
    const result = consentSchema.safeParse({ ...valido, acceptedHealthData: false });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe(
      'É preciso autorizar o uso dos dados de saúde para calcular as metas',
    );
  });

  it('rejeita sem a versão dos termos', () => {
    expect(consentSchema.safeParse({ ...valido, termsVersion: '' }).success).toBe(false);
  });
});
