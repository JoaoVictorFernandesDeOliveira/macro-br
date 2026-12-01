# 0002 — Expo para web, Android e iOS em um código só

- **Status:** Aceita
- **Data:** 01/12/2026

## Contexto

O MacroBR precisa rodar na **web** e no **celular** (Android e iOS). É um projeto de uma pessoa só, que vai receber ajustes com frequência. Manter duas interfaces separadas (uma para web e outra para mobile) dobraria o trabalho de cada tela e de cada mudança.

O app é de uso pessoal e diário, com login. Não é um site que precisa aparecer em buscadores.

## Decisão

Usar **Expo** (React Native + React Native Web) com **Expo Router**, em um único app (`apps/app`) que roda na web, no Android e no iOS.

## Alternativas consideradas

- **React (web) + React Native (mobile) separados:** duas interfaces para manter. Cada tela seria feita duas vezes.
- **Só web (PWA):** mais simples, mas fica limitado no celular (notificações, integração com Apple Health e Health Connect).
- **Flutter:** um código só também, mas em Dart. O projeto já é todo em TypeScript, e o `core` é compartilhado em TypeScript.

## Consequências

- Cada tela é escrita uma vez e roda nas três plataformas.
- O MVP já sai na web e no celular ao mesmo tempo.
- Lembretes (notificações) e armazenamento offline ficam mais simples com as bibliotecas do Expo.
- Algumas coisas específicas da web (como SEO) ficam mais limitadas, o que não faz falta para este app.
- Integrações com Apple Health e Health Connect exigem um _development build_ (não rodam no Expo Go).
