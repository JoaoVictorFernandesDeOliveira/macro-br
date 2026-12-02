import { CURRENT_TERMS_VERSION } from '@macro-br/contracts';
import type { LegalDocument } from './types';

/*
 * Rascunho escrito para o projeto. Antes do lançamento público, vale a revisão de um advogado.
 * Mudou o texto = nova CURRENT_TERMS_VERSION no packages/contracts (o app pede o aceite de novo).
 */
export const terms: LegalDocument = {
  title: 'Termos de Uso',
  version: CURRENT_TERMS_VERSION,
  updatedAt: '2 de dezembro de 2026',
  sections: [
    {
      title: '1. O que é o MacroBR',
      paragraphs: [
        'O MacroBR é um app gratuito e de código aberto para acompanhar calorias, proteína, água, peso e treinos, com base na tabela brasileira de alimentos (TACO) e em regras de cálculo tiradas de estudos científicos.',
        'É um projeto pessoal do desenvolvedor João Victor Fernandes De Oliveira, sem fins comerciais: não tem anúncios, assinatura nem venda de dados.',
      ],
    },
    {
      title: '2. Quem pode usar',
      paragraphs: ['O MacroBR é só para maiores de 18 anos.'],
    },
    {
      title: '3. Não é orientação médica nem nutricional',
      paragraphs: [
        'Os números do app são estimativas, mostradas como faixa (mínimo, média e máximo), porque nenhum cálculo é exato para todo mundo. Eles servem para acompanhar o seu dia a dia, não para diagnosticar, tratar ou substituir um médico ou nutricionista.',
        'Se você tem gestação ou amamentação, diabetes, doença renal ou histórico de transtorno alimentar, o app entra no modo acompanhamento: ele não calcula metas e usa as metas definidas pelo seu profissional de saúde.',
        'Antes de mudar sua alimentação ou seus treinos de forma importante, procure um profissional de saúde.',
      ],
    },
    {
      title: '4. Sua conta',
      paragraphs: [
        'Você é responsável por manter sua senha em segredo e pelas informações que registra. Use dados verdadeiros: as metas dependem deles.',
      ],
    },
    {
      title: '5. Uso correto',
      paragraphs: [
        'Não é permitido tentar acessar a conta ou os dados de outra pessoa, sobrecarregar o serviço de propósito ou usá-lo para qualquer coisa ilegal. Contas usadas assim podem ser encerradas.',
      ],
    },
    {
      title: '6. Cálculos e fontes',
      paragraphs: [
        'Cada regra de cálculo tem uma fonte científica, que você pode ver em "Por que esse valor?". As regras podem ser atualizadas quando surgirem estudos melhores; as metas antigas continuam registradas como eram na época.',
        'Os valores dos alimentos vêm da TACO (NEPA/UNICAMP) e de outras bases citadas no app, e podem ter diferenças em relação ao alimento que você comeu.',
      ],
    },
    {
      title: '7. Disponibilidade',
      paragraphs: [
        'Por ser um projeto pessoal e gratuito, o MacroBR pode ficar fora do ar, mudar ou ser encerrado. Se ele for encerrado, você será avisado com antecedência para exportar seus dados.',
      ],
    },
    {
      title: '8. Código aberto',
      paragraphs: [
        'O código do MacroBR é público, sob a licença AGPL-3.0, no GitHub (JoaoVictorFernandesDeOliveira/macro-br).',
      ],
    },
    {
      title: '9. Encerrar a conta',
      paragraphs: [
        'Você pode excluir sua conta a qualquer momento pelo app. Todos os seus dados são apagados de verdade.',
      ],
    },
    {
      title: '10. Mudanças nestes termos',
      paragraphs: [
        'Se estes termos mudarem, a versão nova aparece no app e você precisa aceitá-la de novo para continuar usando.',
      ],
    },
    {
      title: '11. Lei aplicável',
      paragraphs: ['Estes termos seguem as leis do Brasil.'],
    },
  ],
};
