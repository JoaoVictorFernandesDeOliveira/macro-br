# 0001 — Monorepo com pnpm workspaces e Turborepo

- **Status:** Aceita
- **Data:** 01/12/2026

## Contexto

O MacroBR tem uma API, um app (web e mobile) e uma lógica de cálculo que precisa ser **a mesma** em todos os lugares. Se a API e o app tiverem cópias diferentes do cálculo da TMB ou da proteína, os números podem divergir. O projeto também vai mudar com frequência, então uma mudança precisa aparecer em todo lugar de uma vez.

## Decisão

Usar um **monorepo** (um único repositório) com:

- **pnpm workspaces** para ligar os pacotes (`apps/*` e `packages/*`) sem publicar nada;
- **Turborepo** para rodar `build`, `typecheck` e `test` na ordem certa, com cache.

A lógica de cálculo fica em `packages/core` e é usada pela API e pelo app.

## Alternativas consideradas

- **Repositórios separados (API, app, core):** exigiria publicar o `core` como pacote e sincronizar versões entre repositórios. Muito trabalho para um projeto de uma pessoa.
- **npm ou Yarn workspaces:** funcionam, mas o pnpm é mais rápido, ocupa menos espaço em disco e é mais rígido com dependências não declaradas.
- **Nx:** mais completo, mas com mais configuração do que o projeto precisa agora.

## Consequências

- Uma mudança no `core` aparece na API e no app no mesmo commit, e o TypeScript aponta tudo o que quebrou.
- Um único CI testa tudo.
- Todo mundo que for rodar o projeto precisa usar o pnpm (a versão fica no `packageManager` do `package.json`).
