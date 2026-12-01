# 0007 — Autenticação com Better Auth

- **Status:** Aceita
- **Data:** 01/12/2026

## Contexto

O MacroBR guarda dados de saúde, que a LGPD trata como sensíveis. O login precisa guardar a senha com segurança, controlar sessões e, no futuro, permitir "esqueci a senha" e login com Google. Um erro de segurança feito à mão nessa parte expõe dados sensíveis.

## Decisão

- Usar o **Better Auth** na API (Hono), com o adaptador do **Drizzle** e as tabelas `sessions`, `accounts` e `verifications` (migration `0001`).
- **Login por e-mail e senha.** A senha é guardada só como hash, em `accounts.password`; a tabela `users` não tem senha.
- **IDs em UUID**, como no resto do banco.
- **Cadastro só por `POST /v1/cadastro`**, que valida os dois consentimentos da LGPD com o `packages/contracts`, cria a conta pelo Better Auth e guarda o consentimento com a versão dos termos. Se o consentimento não for salvo, a conta é desfeita. A rota de cadastro direto do Better Auth (`/api/auth/sign-up/email`) fica desligada, para ninguém criar conta sem consentimento.
- **Login, logout e sessão** pelas rotas do próprio Better Auth em `/api/auth/*`.
- **Excluir conta** (`DELETE /v1/conta`) encerra a sessão e apaga tudo com `deleteUserAccount`.

## Alternativas consideradas

- **Fazer a autenticação à mão:** daria para aprender cada detalhe, mas é fácil errar em hash de senha, expiração de sessão e proteção contra ataques.
- **Auth.js / Lucia:** o Auth.js é mais voltado ao Next.js; o Lucia deixou de ser mantido como biblioteca.
- **Serviços prontos (Clerk, Auth0, Supabase Auth):** os dados de login ficariam com terceiros e os planos gratuitos têm limites, o que vai contra o ADR 0005.

## Consequências

- A senha nunca é guardada em texto puro, e as sessões expiram sozinhas.
- O app Expo vai usar o plugin do Better Auth para Expo quando a Fase 3 começar.
- A API precisa da variável de ambiente com o segredo das sessões (nunca no Git).
- O Better Auth exige colunas próprias em `users` (`name`, `email_verified`, `image`, `updated_at`).
