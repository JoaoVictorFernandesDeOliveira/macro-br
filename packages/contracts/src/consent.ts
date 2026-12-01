import { z } from 'zod';

/**
 * Consentimento do cadastro (LGPD).
 * Os dois aceites são obrigatórios e separados: os dados de saúde são sensíveis
 * e precisam de consentimento específico e destacado (Lei 13.709/2018, art. 11, I).
 */
export const consentSchema = z.strictObject({
  /** Versão dos Termos de Uso e da Política de Privacidade aceitos (ex.: "2026-12-01"). */
  termsVersion: z.string().min(1),
  acceptedTerms: z.literal(true, 'É preciso aceitar os Termos de Uso e a Política de Privacidade'),
  acceptedHealthData: z.literal(
    true,
    'É preciso autorizar o uso dos dados de saúde para calcular as metas',
  ),
});
export type Consent = z.infer<typeof consentSchema>;
