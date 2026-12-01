# 0006 — Banco: Drizzle com migrations, PGlite nos testes e Neon em produção

- **Status:** Aceita
- **Data:** 01/12/2026

## Contexto

O MacroBR guarda dados de saúde, refeições e metas em PostgreSQL. O schema vai mudar com frequência, e cada mudança precisa ser rastreável. Os testes do banco precisam rodar no computador de quem desenvolve e no CI sem instalar PostgreSQL e sem criar conta em nenhum serviço (custo zero, ADR 0005).

## Decisão

- **Drizzle ORM** para o schema, escrito em TypeScript em `packages/db/src/schema`.
- **Migrations SQL geradas pelo drizzle-kit** (`pnpm --filter @macro-br/db db:generate`) e versionadas no Git em `packages/db/migrations`. O banco nunca é alterado à mão.
- **Os enums do banco vêm do `packages/contracts`**: uma opção nova (ex.: um tipo de treino) é adicionada só lá, e a próxima migration leva a mudança ao banco.
- **Regras importantes também ficam no banco**, como `CHECK` (idade mínima de 18 anos, faixa mín ≤ média ≤ máx, 1 a 14 treinos por semana, pelo menos uma medida), para o dado ficar correto mesmo se a API falhar.
- **PGlite** (PostgreSQL em memória, dentro do Node) para os testes: cada teste cria um banco limpo e aplica as migrations.
- **Neon** só quando a API for para o ar.
- **Excluir conta** é a função `deleteUserAccount`, numa transação: apaga as refeições e depois o usuário, que leva todo o resto em cascata.

## Alternativas consideradas

- **Prisma:** também gera migrations, mas o schema fica numa linguagem própria e não reaproveita os enums do `contracts`.
- **PostgreSQL com Docker nos testes:** mais fiel à produção, mas exige instalar Docker e deixa o CI mais lento.
- **SQLite nos testes:** não é PostgreSQL (tipos, enums e arrays são diferentes), então os testes não provariam que as migrations funcionam.

## Consequências

- Os testes do banco rodam em qualquer máquina com `pnpm test`, sem configuração.
- Toda mudança de schema aparece como um arquivo SQL no pull request.
- Os arquivos de `packages/db/migrations` são gerados: não são formatados pelo Prettier nem editados à mão.
- Um alimento usado em refeições não pode ser apagado da base; por isso a exclusão de conta apaga as refeições primeiro.
- A conexão com o Neon no Cloudflare Workers precisa usar um driver com suporte a transação (será decidido junto com a API).
