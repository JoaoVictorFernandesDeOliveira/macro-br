# 0005 — Hospedagem e distribuição com custo zero

- **Status:** Aceita
- **Data:** 01/12/2026

## Contexto

O MacroBR é um projeto pessoal e de portfólio, sem receita. A decisão é que **tudo funcione de graça**: hospedagem do app web, da API e do banco, e a distribuição do app de celular.

O app tem quatro partes: o app web (o Expo gera um site estático), a API (Hono), o banco (PostgreSQL) e o app de celular (Android e iOS).

## Decisão

| Parte                   | Onde                                                          | Plano                                                                                                  |
| ----------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| App web                 | Cloudflare (Pages/Workers, arquivos estáticos)                | Gratuito. Arquivos estáticos são servidos sem limite                                                   |
| API (Hono)              | Cloudflare Workers                                            | Gratuito: 100.000 requisições por dia, 10 ms de CPU por requisição                                     |
| Banco (PostgreSQL)      | Neon                                                          | Gratuito e permanente: 1 GB por projeto, desliga sozinho quando parado e volta em poucos milissegundos |
| Build do app de celular | EAS Build (Expo)                                              | Gratuito: 30 builds por mês                                                                            |
| Android                 | Arquivo **APK** instalado direto no celular                   | Sem loja, sem custo                                                                                    |
| iPhone                  | **App web** no navegador (pode ser adicionado à tela inicial) | Sem custo                                                                                              |

Não serão usados: Google Play (taxa única de US$ 25), App Store (US$ 99 por ano), domínio próprio pago e APIs de IA pagas.

## Alternativas consideradas

- **Publicar nas lojas:** mais fácil de instalar para outras pessoas, mas tem custo. Pode ser revisto no futuro com um novo ADR.
- **Render, Railway ou Fly.io para a API:** os planos gratuitos dessas plataformas são mais limitados ou desligam o servidor e demoram para voltar. O Hono foi feito para rodar em ambientes como o Workers.
- **Supabase para o banco:** também tem plano gratuito, mas com menos projetos, e pausa o banco depois de um tempo sem uso.

## Consequências

- O app pode ficar no ar sem custo, dentro dos limites gratuitos, que são muito maiores do que o uso esperado.
- A API precisa ser compatível com o Cloudflare Workers (sem APIs exclusivas do Node.js) e acessar o Neon pelo driver serverless (HTTP).
- No Android, instalar o APK exige permitir "instalar apps de fontes desconhecidas".
- **No iPhone, o MacroBR roda pelo navegador.** Por isso, a integração com o **Apple Health** fica fora enquanto não houver conta de desenvolvedor da Apple. A integração com o **Health Connect** (Android) continua possível pelo APK.
- **Chat de IA:** nenhum plano gratuito de hospedagem roda um modelo de IA no servidor. A solução gratuita será definida na Fase 5. As opções são: o modelo rodar no próprio aparelho ou navegador da pessoa, ou rodar só no computador do desenvolvedor para demonstração. Enviar dados de saúde para APIs de terceiros vai contra a seção de privacidade (LGPD) do README.
- Os limites dos planos gratuitos podem mudar. Eles foram conferidos em 01/12/2026 e devem ser revistos antes de colocar o app no ar.
