export interface LegalSection {
  title: string;
  paragraphs: string[];
}

export interface LegalDocument {
  title: string;
  /** Igual a CURRENT_TERMS_VERSION do packages/contracts: é a versão que a pessoa aceita. */
  version: string;
  updatedAt: string;
  sections: LegalSection[];
}

/**
 * Contato para pedidos sobre dados pessoais. Precisa ser preenchido antes de o app
 * ficar disponível ao público.
 */
export const PRIVACY_CONTACT = 'o e-mail de contato, que será publicado aqui antes do lançamento';
