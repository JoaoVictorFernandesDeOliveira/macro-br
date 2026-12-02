# MacroBR

> App web e mobile para controle de **calorias, proteína e água**, com base de alimentos brasileira (TACO), **margem de erro mín–média–máx** em tudo e **regras de cálculo baseadas em estudos científicos**.

![status](https://img.shields.io/badge/status-em%20desenvolvimento-orange)
![licença](https://img.shields.io/badge/licen%C3%A7a-AGPL--3.0-blue)
[![CI](https://github.com/JoaoVictorFernandesDeOliveira/macro-br/actions/workflows/ci.yml/badge.svg)](https://github.com/JoaoVictorFernandesDeOliveira/macro-br/actions/workflows/ci.yml)

---

## Sumário

- [Sobre o projeto](#sobre-o-projeto)
- [Problema que resolve](#problema-que-resolve)
- [Diferenciais](#diferenciais)
- [Funcionalidades](#funcionalidades)
- [Regras de cálculo e fontes científicas](#regras-de-cálculo-e-fontes-científicas)
- [Stack](#stack)
- [Arquitetura](#arquitetura)
- [Roadmap](#roadmap)
- [Como rodar no seu computador](#como-rodar-no-seu-computador)
- [Padrões do projeto](#padrões-do-projeto)
- [Aviso importante](#aviso-importante)
- [Licença](#licença)

---

## Sobre o projeto

O **MacroBR** nasceu de um controle real de dieta feito em planilha: registro diário de refeições, gasto calórico, peso e déficit semanal. A planilha funcionou, mas ficou difícil de visualizar e trabalhosa de manter. O objetivo do app é automatizar esse controle, mantendo as mesmas regras que já foram testadas na prática, e deixar cada número explicado com a fonte científica por trás.

É um projeto pessoal, open source e de portfólio, desenvolvido com commits frequentes e documentação desde o primeiro dia.

## Problema que resolve

- Apps populares usam bases de alimentos estrangeiras e mostram valores "exatos" que, na prática, são estimativas.
- Quem faz dieta raramente sabe **o quanto pode estar errando** na contagem, nem se o déficit da semana foi real.
- As recomendações (calorias, proteína, ritmo de perda) costumam ser genéricas e sem explicação de onde vêm.

## Diferenciais

- **Base brasileira:** alimentos da TACO/TBCA, comida do dia a dia (pão de queijo, coxinha, feijão, churrasco) e cadastro de alimentos próprios.
- **Margem de erro em tudo:** consumo, déficit e proteína sempre em **mínimo, média e máximo**.
- **Metas de referência por perfil:** déficit e proteína mudam conforme sexo, idade, peso, % de gordura, nível de treino e objetivo, sempre com base em estudos e editáveis pela pessoa.
- **Tudo com fonte:** cada regra de cálculo aponta para o estudo que a sustenta (autor, ano, DOI).
- **Grátis e open source:** e com custo zero para manter no ar (ver [ADR 0005](docs/decisoes/0005-hospedagem-gratuita.md)).
- **Tema claro e escuro:** segue a configuração do celular e pode ser trocado no Perfil.

---

## Funcionalidades

### 1. Avaliação inicial (onboarding)

Primeira etapa do app. A pessoa informa:

| Dado | Obrigatório | Uso |
|---|---|---|
| Sexo, idade, peso e altura | ✅ | Cálculo da TMB e do gasto diário |
| Objetivo (**um só**: perder gordura, ganhar massa, recomposição ou manter) | ✅ | Define déficit/superávit e proteína. Quem tenta marcar perder gordura **e** ganhar massa é levado para a **Recomposição**, com aviso |
| Dia a dia, sem contar treinos (sentado a maior parte do dia, em pé/andando parte do dia, se movimenta bastante) | ✅ | Ajusta o gasto diário. Não depende de a pessoa trabalhar |
| Treinos: **cada tipo** (musculação, cardio, esporte) com **vezes por semana** e **duração média**, ou "não treino no momento" | ✅ | Soma o gasto de cada tipo de treino ao gasto diário |
| % de gordura por **bioimpedância** (balança ou avaliação) | Opcional | Calcula massa magra e deixa as metas mais precisas |
| Medida da cintura | Opcional | Estimativa complementar de composição corporal |
| Peso-alvo e prazo | Opcional | Previsão de quando a meta é atingida |
| Preferências e restrições alimentares (alergias/intolerâncias, tipo de dieta, alimentos que não come, orçamento) | Opcional | Filtra as sugestões de alimentação para não indicar o que a pessoa não pode ou não quer comer |
| Condições de saúde (gestação/amamentação, diabetes, doença renal, histórico de transtorno alimentar) | ✅ | Segurança: mostra um aviso específico para cada condição, com o profissional indicado, e ativa o **modo acompanhamento** (ver abaixo) |

O app devolve:

- Gasto diário estimado (TMB e GET).
- Meta de calorias (faixa mín–máx) e déficit/superávit de referência para o perfil, segundo os estudos. A pessoa pode ajustar a própria meta.
- Proteína mínima e alvo (calculada pela massa magra quando há mais gordura corporal).
- Ritmo esperado (kg/semana) e previsão de chegada ao peso-alvo.
- **"Por que esse valor?"**: cada número com a fonte científica ao lado.

As metas são **reavaliadas** conforme o peso muda.

#### Modo acompanhamento (condições de saúde)

Quem marca alguma condição de saúde não recebe metas calculadas pelo app. O app continua funcionando para registrar e acompanhar:

- **Aviso por condição**, indicando o profissional: obstetra e nutricionista (gestação/amamentação), endocrinologista e nutricionista (diabetes), nefrologista e nutricionista (doença renal), equipe de saúde (histórico de transtorno alimentar). Para os treinos, a orientação é seguir o médico sobre tipo e intensidade.
- **Metas do profissional (opcional):** a pessoa pode digitar as metas de calorias, proteína e água que o médico ou nutricionista definiu, e indicar quem definiu. As telas Hoje e Semanas passam a comparar com essas metas. O que ficar vazio é só registrado, sem comparação.
- **Histórico de transtorno alimentar:** os números de calorias ficam **escondidos por padrão**. O app mostra só o registro das refeições, da água e dos treinos, e a pessoa só ativa os números se a equipe de saúde recomendar.
- Não há metas de déficit, proteína recomendada pelo app nem sugestões de alimentação.

#### Telas do MVP

O protótipo das telas foi desenhado nos temas claro e escuro: Avaliação inicial (dados), Resultado com as metas, Modo acompanhamento (metas do profissional), Hoje, Diário e Semanas. Os números usados no protótipo são de exemplo e batem com os testes do `packages/core`.

### 2. Registro diário

- Refeições com faixa **mín–máx** de calorias e proteína para cada alimento.
- Considera o **modo de preparo** (azeite, manteiga, fritura, air fryer).
- Alimentos pesados prontos ou crus, com conversão correta.
- Registro de **água**.
- Registro de **atividades** (musculação, cardio, passos) e cálculo do gasto do dia.
- Registro de **peso** com orientação de pesagem padronizada (em jejum, sem roupa, mesmo horário).
- Registro de **medidas** (cintura, quadril, braço, coxa…) junto com o peso, opcional.
- **Lembretes opcionais** (água, pesagem, refeições): vêm desligados e a pessoa escolhe quais quer e em que horário.

### 3. Painel do dia (Hoje)

- O que já foi comido × o que está planejado.
- Quanto falta para a meta de calorias e para a proteína mínima.
- Saldo do dia (déficit/superávit) em **mínimo, média e máximo**.

### 4. Resumo semanal (segunda a domingo)

- Déficit da semana **pelo máximo, pela média e pelo mínimo**.
- Gordura estimada perdida/ganha.
- Proteína média por dia (g e g/kg) comparada com a meta do perfil.
- Dias em que a proteína foi batida.
- Variação do peso na semana.
- Semanas anteriores ficam resumidas, mostrando a **meta daquela semana ao lado do resultado** (ex.: "Meta: déficit 3.500 kcal → Resultado: 3.120 (2.400–3.900), proteína batida 5/7 dias"). A meta é guardada como era na época, já que ela muda quando o peso é reavaliado. Ao tocar na semana, os dias abrem a partir do histórico.

### 5. Gráficos e histórico

- Linha do peso (com média móvel para reduzir o ruído do dia a dia).
- Barras de déficit por semana.
- Evolução da % de gordura (quando houver bioimpedância), tratada como tendência.

### 6. Sugestões de alimentação

- A pessoa informa o que tem em casa ou no cardápio do dia.
- O app sugere **o que e quanto comer** para fechar o dia dentro da meta de calorias e da proteína.
- Divide as sugestões em refeições ao longo do dia.
- Considera o que já foi comido no dia.
- São dicas e combinações de alimentos para bater os números que a própria pessoa definiu, sempre editáveis. **Não é um plano alimentar individual** (atividade privativa do nutricionista) e vem acompanhado do aviso para procurar um nutricionista quando necessário.
- Respeita as preferências e restrições da pessoa (alergias/intolerâncias, tipo de dieta, alimentos que não come) e pode priorizar opções mais baratas conforme o orçamento.

### 7. Inteligência artificial

- **Registro em texto livre:** "comi 2 pães com 4 ovos na manteiga" → itens com faixas de calorias e proteína.
- **Chat/coach:** perguntas sobre a própria dieta, respondidas com os dados do usuário e com fontes. Dá dicas e informações, não prescreve dieta e indica procurar um nutricionista quando a pergunta envolve doença, sintomas ou um plano individual.
- **Exemplo de dia alimentar:** se a pessoa pedir no chat, a IA monta um exemplo de dia com os alimentos que ela tem ou costuma comer, dividido em refeições e batendo a meta de calorias e proteína que ela mesma definiu. É apresentado como **exemplo** (não "sua dieta"), pode ser editado, não fica fixo como plano, vem com o aviso para procurar um nutricionista e não aparece para quem marcou alguma condição de saúde na avaliação inicial.

### 8. Integrações

- **Health Connect** (Android): passos, calorias ativas e treinos.
- **Apple Health** (iOS): fica para quando houver conta de desenvolvedor da Apple, já que no iPhone o app roda pelo navegador (ver [ADR 0005](docs/decisoes/0005-hospedagem-gratuita.md)).
- O gasto do relógio entra como estimativa e é **calibrado pela variação real do peso** ao longo das semanas (gasto adaptativo).

### 9. Conteúdo educativo

- Explicações curtas sobre TMB, déficit, proteína, retenção de líquido, bioimpedância e insulina, sempre com fontes e sem substituir orientação profissional.

### 10. Privacidade e dados (LGPD)

O app guarda dados de saúde (peso, altura, % de gordura, medidas e condições de saúde), que a LGPD (Lei nº 13.709/2018, art. 5º, II) trata como **dados pessoais sensíveis**. Por isso:

- **Consentimento no cadastro**, em duas caixas separadas e **desmarcadas**:
  - ☐ Li e aceito os **Termos de Uso** e a **Política de Privacidade**.
  - ☐ Autorizo o MacroBR a guardar meus **dados de saúde** (peso, altura, % de gordura, medidas e condições de saúde) **para calcular minhas metas e mostrar meu progresso**. Esses dados não são vendidos nem compartilhados. Posso exportar ou apagar tudo a qualquer momento em *Configurações*.
- O consentimento para dados de saúde é **específico e destacado** (art. 11, I). Sem ele o app não consegue calcular as metas, e a tela explica isso.
- **Registro do aceite:** data/hora e versão dos termos aceitos ficam guardadas. Se os termos mudarem, o app pede o aceite de novo.
- **Textos:** os Termos de Uso e a Política de Privacidade ficam em `apps/app/src/legal/`, e a versão atual em `CURRENT_TERMS_VERSION` (`packages/contracts`). A API só aceita cadastro com a versão atual.
- **Configurações → Privacidade:**
  - **Exportar meus dados** (JSON/CSV);
  - **Revogar consentimento**;
  - **Excluir minha conta**, que apaga todos os dados de verdade.
- **Só o necessário:** o app não pede CPF nem outros dados que não usa.
- **Segurança:** senhas com hash, HTTPS e banco protegido. O chat de IA usa modelo local, então os dados não são enviados para APIs de terceiros.

---

## Regras de cálculo e fontes científicas

**Regra do projeto:** nenhuma regra de cálculo entra no código sem fonte. Todas as fontes ficam em `packages/core/src/referencias.ts` e no documento [`docs/regras.md`](docs/regras.md), que lista cada regra, o perfil a que se aplica, o valor e a referência.

Regras iniciais (a lista completa será montada em `docs/regras.md`, cobrindo todos os perfis):

| Regra | Valor | Fonte |
|---|---|---|
| Taxa metabólica basal (TMB) | Equação de Mifflin-St Jeor | Mifflin et al., 1990 — *Am J Clin Nutr* |
| Gasto energético diário (GET) | TMB × nível de atividade da rotina (PAL 1,40–2,40) + treinos em METs | FAO/OMS/UNU, 2004 — *Human energy requirements*; Herrmann et al., 2024 — *J Sport Health Sci*, doi:10.1016/j.jshs.2023.10.010 |
| Meta de calorias por objetivo | Perder: 0,5–1% do peso/semana; ganhar: +10–20%; recomposição: gasto −250 kcal a gasto | Helms et al., 2014; Iraki et al., 2019 — *Sports*, doi:10.3390/sports7070154; Vargas-Molina et al., 2026 — *Eur J Appl Physiol*, doi:10.1007/s00421-026-06209-6 |
| Proteína mínima para quem treina | ~1,6 g/kg/dia | Morton et al., 2018 — *Br J Sports Med*, doi:10.1136/bjsports-2017-097608 |
| Proteína em déficit calórico | 1,8–2,7 g/kg/dia (ou 2,3–3,1 g/kg de massa magra) | Helms et al., 2014 — *Int J Sport Nutr Exerc Metab*, doi:10.1123/ijsnem.2013-0054; *Eur J Sport Sci* 2015, doi:10.1080/17461391.2014.936325 |
| Proteína alta em déficit preserva massa magra | 2,4 × 1,2 g/kg | Longland et al., 2016 — *Am J Clin Nutr*, doi:10.3945/ajcn.115.119339; Pasiakos et al., 2013 — *FASEB J*, doi:10.1096/fj.13-230227 |
| Proteína por refeição e posição geral | 1,4–2,0 g/kg/dia; 20–40 g por refeição | Jäger et al., 2017 — ISSN Position Stand, *J Int Soc Sports Nutr*, doi:10.1186/s12970-017-0177-8 |
| Ritmo de perda para preservar músculo | 0,5–1% do peso por semana | Helms et al., 2014 — *J Int Soc Sports Nutr*, doi:10.1186/1550-2783-11-20 |
| Déficit conforme % de gordura | Mais gordura → déficit pode ser maior | Aragon et al., 2017 — ISSN Position Stand: diets and body composition |
| Margem de erro da tabela de alimentos | ±10% nas calorias e na proteína das refeições | Levine et al., 1987 — *BMJ*, doi:10.1136/bmj.295.6594.369 |
| Energia de 1 kg de gordura | ~7.700 kcal (só como estimativa) | Hall, 2008 — *Int J Obes*, doi:10.1038/sj.ijo.0803720 (mostra que a regra superestima o déficit para quem tem pouca gordura) |

Casos que ainda serão pesquisados e documentados: pessoas com obesidade (proteína por massa magra ou peso ajustado), mulheres, idosos, iniciantes × treinados, ganho de massa (superávit), limites mínimos de calorias e ritmos máximos seguros.

Os valores dos alimentos também têm fonte: a origem de cada base, a licença e o que foi importado ficam em [`docs/fontes-de-dados.md`](docs/fontes-de-dados.md).

### Regras versionadas

As regras vão mudar com o tempo (novos estudos, ajustes de coeficientes, novos perfis). Para isso não bagunçar o histórico:

- Cada regra tem **id, versão e fonte** (ex.: `protein-deficit@v1` → Helms et al., 2014).
- Mudar uma regra = criar uma **nova versão** com a nova fonte e novos testes. A versão antiga continua no código.
- Cada meta salva no banco guarda **qual versão de regra a gerou**. Assim, as semanas antigas mostram a meta da época, calculada pela regra da época.
- O `docs/regras.md` lista todas as versões, o que mudou e por quê.

---

## Stack

| Camada | Tecnologia | Por quê |
|---|---|---|
| Monorepo | pnpm workspaces + Turborepo | Um repositório para API, app e pacotes compartilhados, com builds e testes em cache |
| App (web + Android + iOS) | Expo (React Native + React Native Web) + Expo Router | Um código só para as três plataformas |
| Dados no app | TanStack Query | Cache e sincronização com a API; base para o modo offline |
| API | Hono + `@hono/zod-openapi`, rodando no Cloudflare Workers | Leve, tipada, gera documentação OpenAPI e cliente tipado para o app |
| Contratos | Zod (`packages/contracts`) | Formato dos dados definido uma vez e usado na API e no app |
| Autenticação | Better Auth (e-mail e senha, sessões) | Senha só com hash, sessões seguras e cadastro que exige os consentimentos da LGPD (ver [ADR 0007](docs/decisoes/0007-autenticacao-better-auth.md)) |
| Banco | PostgreSQL + Drizzle ORM | Schema em TypeScript, migrations versionadas no Git |
| Cálculos | TypeScript (`packages/core`) | Funções puras com regras versionadas e fontes científicas |
| Testes | Vitest | Toda função do `core` testada |
| CI | GitHub Actions | Lint, checagem de tipos e testes a cada push |
| Bases de alimentos | TACO/TBCA, USDA FoodData Central, Open Food Facts | Base brasileira primeiro, outras como complemento |
| Integrações de saúde | Health Connect (Apple Health no futuro) | Passos, calorias ativas e treinos |
| Hospedagem (custo zero) | Cloudflare (app web e API), Neon (PostgreSQL), EAS Build (APK Android) | Planos gratuitos; Android por APK e iPhone pelo navegador |

## Arquitetura

O projeto é pensado para **mudar com frequência**: cada ajuste deve ficar em um lugar só, e o TypeScript deve apontar tudo o que for afetado.

```
macro-br/
├── apps/
│   ├── api/                   # Hono + Drizzle + PostgreSQL
│   │   └── src/modules/       # auth, avaliacao, alimentos, diario, semanas, privacidade, ia…
│   └── app/                   # Expo (web + Android + iOS em um código só)
│       └── src/
│           ├── app/           # telas (Expo Router)
│           ├── features/      # mesmas funcionalidades dos módulos da API
│           └── components/    # componentes visuais reutilizáveis
├── packages/
│   ├── core/                  # cálculos puros (TMB, GET, déficit, proteína, faixas mín–máx)
│   │   └── src/
│   │       ├── rules/         # regras versionadas (ex.: protein-deficit/v1.ts)
│   │       └── referencias.ts # todas as fontes científicas
│   ├── contracts/             # schemas Zod compartilhados entre app e API
│   └── db/                    # schema do banco, migrations e seeds (TACO)
├── docs/
│   ├── regras.md              # tabela de regras × perfis × versões × fontes
│   └── decisoes/              # ADRs: registro das decisões de arquitetura
├── .github/
│   └── workflows/             # CI (lint, tipos e testes)
├── LICENSE
└── README.md
```

### Princípios

1. **Organização por funcionalidade:** cada funcionalidade (diário, semanas, privacidade…) tem a sua pasta na API e no app. Funcionalidade nova = pasta nova, sem mexer nas outras.
2. **Contratos únicos:** os formatos dos dados ficam em `packages/contracts` (Zod) e são usados para validar a API, os formulários do app e gerar os tipos. Mudou um campo, o compilador mostra tudo o que precisa ser ajustado.
3. **Cálculos isolados:** o `packages/core` não conhece banco nem tela. São funções puras, fáceis de testar e usadas pela API e pelo app, então o mesmo número aparece em todo lugar.
4. **Regras versionadas:** cada regra de cálculo tem versão e fonte. O banco guarda qual versão gerou cada meta, então mudar uma regra não altera o histórico (ver [Regras versionadas](#regras-versionadas)).
5. **Banco com migrations:** toda mudança no schema vira uma migration no Git, com histórico de quando e por que cada tabela mudou.
6. **Base de alimentos extensível:** cada alimento guarda a fonte (TACO, TBCA, USDA, Open Food Facts, usuário) e os nutrientes por 100 g com mín e máx; o modo de preparo fica em uma tabela própria que ajusta os valores. Nova base = nova importação, sem mudar a estrutura.
7. **Decisões registradas:** cada decisão de arquitetura vira um ADR curto em `docs/decisoes/`, explicando o contexto, a escolha e as alternativas.

---

## Roadmap

- [x] **Fase 0 — Planejamento:** README, escopo do MVP, telas (Hoje, Diário, Semanas, Avaliação inicial)
- [x] **Fase 1 — Base:** monorepo (pnpm + Turborepo), CI, `packages/core` com as primeiras regras versionadas e testes, `referencias.ts`, `packages/contracts`, `docs/regras.md` e primeiros ADRs
- [x] **Fase 2 — API e banco:** API em Hono com Better Auth, `packages/db` com Drizzle e migrations, modelo de dados (usuários, consentimentos com data/hora e versão dos termos, avaliações, metas com a versão da regra usada, alimentos da TACO, refeições, pesagens, medidas, água e treinos), resumos do dia e da semana com a meta da época, e exportação dos dados
- [ ] **Fase 3 — App web + mobile (Expo):** cadastro com consentimento (LGPD), avaliação inicial, Hoje, Diário (refeições, água, atividades, peso e medidas), Semanas, gráficos, Termos de Uso e Política de Privacidade, exportar dados e excluir conta — **MVP**
- [ ] **Fase 4 — Lembretes e offline:** lembretes opcionais (água, pesagem, refeições) e uso sem internet com sincronização depois
- [ ] **Fase 5 — IA:** registro em texto livre, chat/coach, exemplo de dia alimentar
- [ ] **Fase 6 — Sugestões de alimentação:** passo de preferências e restrições na avaliação inicial e sugestões filtradas por elas
- [ ] **Fase 7 — Integrações:** Health Connect e gasto adaptativo (Apple Health quando houver conta de desenvolvedor da Apple)

**Depois do MVP (sem fase definida):** relatório em PDF para levar ao nutricionista ou médico e fotos de progresso.

**Fora do escopo por enquanto:** registro pela câmera (foto do prato ou do rótulo para estimar calorias). Pode voltar depois das fases acima.

## Como rodar no seu computador

Precisa do **Node.js** (versão do arquivo `.nvmrc`) e do **pnpm** (versão do `package.json`).

```bash
pnpm install   # instala tudo
pnpm dev       # sobe a API e o app juntos
```

- **App:** abra <http://localhost:8081> no navegador.
- **API:** roda em <http://localhost:8787>, com a documentação em <http://localhost:8787/v1/openapi.json>.
- **Banco:** um PostgreSQL local (PGlite) gravado em `apps/api/.data`, com a base TACO já carregada. Para começar do zero, apague essa pasta.

Outros comandos, todos na raiz:

| Comando | O que faz |
|---|---|
| `pnpm test` | Roda os testes de todos os pacotes |
| `pnpm typecheck` | Confere os tipos do TypeScript |
| `pnpm lint` | Procura erros comuns no código |
| `pnpm format` | Formata o código com o Prettier |

---

## Padrões do projeto

- **Commits:** [Conventional Commits](https://www.conventionalcommits.org/pt-br/) (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`).
- **Testes:** toda função do `core` com teste unitário.
- **Fontes:** toda regra de cálculo com referência em `referencias.ts` e em `docs/regras.md`.
- **Idioma:** código em inglês; documentação e interface em português.
- **Banco:** toda mudança de schema por migration (Drizzle), nunca alteração manual.
- **Regras:** regra alterada = nova versão, nunca edição da versão antiga.
- **Decisões:** toda decisão de arquitetura registrada como ADR em `docs/decisoes/`.

## Aviso importante

Este app é uma ferramenta de acompanhamento e educação para **maiores de 18 anos**. **Não substitui** nutricionista, nutrólogo ou médico. Pessoas gestantes, menores de idade, com diabetes, doença renal ou histórico de transtorno alimentar devem procurar acompanhamento profissional antes de seguir qualquer meta.

### Dentro da lei

A prescrição dietética e a elaboração de plano alimentar individual são atividades privativas do nutricionista (Lei nº 8.234/1991, art. 3º; Nota Técnica CFN nº 82/2023). Por isso, o MacroBR segue estas regras:

- **Informa e acompanha, não prescreve:** os números são estimativas e metas de referência tiradas de estudos, e a pessoa pode ajustar a própria meta.
- **Linguagem:** usa "meta", "estimativa", "referência" e "sugestão". Não usa "sua dieta" nem "seu plano alimentar".
- **Sugestões de alimentação:** são dicas e combinações editáveis, não um cardápio fixo, e sempre vêm com o aviso para procurar um nutricionista quando necessário.
- **Condições de saúde:** quem marca alguma condição na avaliação inicial não recebe metas calculadas pelo app nem sugestões de alimentação. Recebe um aviso indicando o profissional e pode usar as metas que o próprio profissional definiu (modo acompanhamento).
- **IA:** o chat não se apresenta como nutricionista, só monta "exemplos de dia alimentar" editáveis com base na meta que a pessoa definiu e encaminha para um profissional quando a pergunta envolve doença, sintomas ou plano individual.

## Licença

Distribuído sob a licença **GNU AGPL-3.0**. Veja [`LICENSE`](LICENSE).

Em resumo: você pode usar, estudar, modificar e distribuir o código, desde que mantenha os créditos e **disponibilize o código-fonte das suas modificações sob a mesma licença**, inclusive quando o app for oferecido pela internet.
