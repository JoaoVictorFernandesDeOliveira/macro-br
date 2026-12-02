import { CURRENT_TERMS_VERSION } from '@macro-br/contracts';
import { PRIVACY_CONTACT, type LegalDocument } from './types';

/*
 * Rascunho escrito para o projeto, seguindo a LGPD (Lei nº 13.709/2018).
 * Antes do lançamento público, vale a revisão de um advogado.
 * Mudou o texto = nova CURRENT_TERMS_VERSION no packages/contracts (o app pede o aceite de novo).
 */
export const privacy: LegalDocument = {
  title: 'Política de Privacidade',
  version: CURRENT_TERMS_VERSION,
  updatedAt: '2 de dezembro de 2026',
  sections: [
    {
      title: '1. Quem cuida dos seus dados',
      paragraphs: [
        'O controlador dos dados é João Victor Fernandes De Oliveira, desenvolvedor do MacroBR, pessoa física.',
        `Para qualquer pedido sobre seus dados, use as opções do próprio app ou ${PRIVACY_CONTACT}.`,
      ],
    },
    {
      title: '2. Que dados o app guarda',
      paragraphs: [
        'Cadastro: nome (opcional), e-mail e senha. A senha nunca é guardada como texto: só um código (hash) que não permite descobrir a senha.',
        'Consentimentos: o que você aceitou, quando e em qual versão destes textos.',
        'Avaliação: sexo, idade, peso, altura, objetivo, rotina, treinos e, se você informar, % de gordura, medida da cintura e condições de saúde.',
        'Registros: refeições, alimentos que você cadastrar, pesagens, medidas, água e treinos.',
        'Segurança da sessão: enquanto você está logado, ficam guardados o endereço IP e o tipo de navegador ou aparelho, para proteger a conta.',
        'Peso, medidas, % de gordura e condições de saúde são dados pessoais sensíveis (LGPD, art. 5º, II) e recebem um cuidado extra.',
      ],
    },
    {
      title: '3. Para que os dados são usados',
      paragraphs: [
        'Só para o app funcionar para você: calcular suas metas, mostrar o seu dia, as semanas e o seu progresso, e manter sua conta segura.',
        'Os dados não são usados para propaganda, não são vendidos e não são usados para criar perfis para terceiros.',
      ],
    },
    {
      title: '4. Base legal',
      paragraphs: [
        'O app usa seus dados com o seu consentimento (LGPD, art. 7º, I). Para os dados de saúde, o consentimento é específico e separado (LGPD, art. 11, I): é a segunda caixa do cadastro.',
      ],
    },
    {
      title: '5. Com quem os dados ficam',
      paragraphs: [
        'Os dados não são vendidos nem compartilhados com terceiros para uso deles.',
        'Para o app funcionar, eles ficam guardados em empresas de hospedagem contratadas, que atuam apenas como operadoras, seguindo as instruções do MacroBR: a Cloudflare (servidores do app e da API) e a Neon (banco de dados). Os servidores dessas empresas podem ficar fora do Brasil, o que é permitido pela LGPD nas condições do art. 33.',
      ],
    },
    {
      title: '6. Por quanto tempo',
      paragraphs: [
        'Enquanto sua conta existir. Ao excluir a conta, todos os seus dados são apagados de verdade, e não só escondidos. As sessões de login expiram sozinhas.',
      ],
    },
    {
      title: '7. Seus direitos',
      paragraphs: [
        'A LGPD (art. 18) garante que você pode, a qualquer momento: confirmar que o app tem dados seus, acessá-los, corrigi-los, levá-los para outro serviço, pedir que sejam apagados, saber com quem são compartilhados e revogar o consentimento.',
        'No app você pode baixar uma cópia de todos os seus dados em um arquivo e excluir sua conta. Revogar o consentimento dos dados de saúde impede o cálculo das metas, e o app explica isso antes.',
        'Se achar que seus direitos não foram respeitados, você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).',
      ],
    },
    {
      title: '8. Segurança',
      paragraphs: [
        'A conexão é sempre criptografada (HTTPS), a senha é guardada só como hash e cada pessoa só tem acesso aos próprios dados. Nenhum sistema é 100% seguro; se houver um incidente que traga risco a você, você será avisado.',
      ],
    },
    {
      title: '9. Menores de idade',
      paragraphs: ['O app não é para menores de 18 anos e não coleta dados deles de propósito.'],
    },
    {
      title: '10. Cookies',
      paragraphs: [
        'O app usa só o cookie de sessão, necessário para manter você logado. Não há cookies de propaganda nem de rastreamento.',
      ],
    },
    {
      title: '11. Mudanças nesta política',
      paragraphs: [
        'Se esta política mudar, a versão nova aparece no app e você precisa aceitá-la de novo para continuar usando.',
      ],
    },
  ],
};
