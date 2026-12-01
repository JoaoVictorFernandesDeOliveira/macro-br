# Decisões de arquitetura (ADRs)

Cada arquivo desta pasta registra **uma decisão importante** do projeto: o contexto, o que foi decidido, as alternativas consideradas e as consequências. Assim, daqui a meses dá para saber por que cada escolha foi feita, antes de mudar algo.

## Lista

| Nº | Decisão | Status |
| --- | --- | --- |
| [0001](0001-monorepo-pnpm-turborepo.md) | Monorepo com pnpm workspaces e Turborepo | Aceita |
| [0002](0002-expo-web-e-mobile.md) | Expo para web, Android e iOS em um código só | Aceita |
| [0003](0003-regras-versionadas.md) | Regras de cálculo versionadas e com fonte | Aceita |
| [0004](0004-licenca-agpl.md) | Licença AGPL-3.0 | Aceita |
| [0005](0005-hospedagem-gratuita.md) | Hospedagem e distribuição com custo zero | Aceita |
| [0006](0006-banco-drizzle-pglite.md) | Banco: Drizzle com migrations, PGlite nos testes e Neon em produção | Aceita |
| [0007](0007-autenticacao-better-auth.md) | Autenticação com Better Auth | Aceita |

## Como criar um ADR

1. Copie o [`modelo.md`](modelo.md) com o próximo número: `NNNN-titulo-curto.md`.
2. Preencha contexto, decisão, alternativas e consequências.
3. Adicione a linha na tabela acima.
4. Uma decisão nunca é apagada. Se mudar, crie um ADR novo e marque o antigo como **Substituída por NNNN**.

**Status possíveis:** Proposta · Aceita · Substituída por NNNN · Descartada
