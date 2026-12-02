# Regras de cálculo

Este documento lista todas as regras de cálculo do MacroBR: o que cada uma calcula, para quem vale, o valor usado e o estudo que a sustenta.

**Regra do projeto:** nenhuma regra de cálculo entra no código sem fonte. As fontes ficam em [`packages/core/src/referencias.ts`](../packages/core/src/referencias.ts) e aqui.

## Como as regras são versionadas

- Cada regra tem um **id** e uma **versão** (ex.: `bmr-mifflin-st-jeor@v1`).
- Mudar uma regra (novo estudo, novo coeficiente, nova margem) = criar uma **nova versão**, com fonte e testes. A versão antiga continua no código.
- Cada meta salva no banco guarda **qual versão de regra a gerou**. Assim, as semanas antigas mostram a meta da época, calculada pela regra da época.
- Toda mudança de versão é registrada no histórico da regra, neste documento.

Veja também a decisão [ADR 0003 — Regras de cálculo versionadas](decisoes/0003-regras-versionadas.md).

## Como os resumos juntam as faixas

Os resumos do dia e da semana (`/v1/resumo/dia` e `/v1/resumo/semana`) não criam regras novas: só juntam as faixas que as regras abaixo já calculam.

- **Saldo do dia = gasto do dia − comido.** Positivo é déficit, negativo é superávit. O mínimo do saldo usa o gasto mínimo e o máximo do comido; o máximo usa o contrário. Assim a faixa nunca fica mais estreita do que a incerteza real.
- **Só o que foi comido entra no saldo.** Refeições planejadas aparecem separadas.
- **Dia sem refeição registrada não entra na semana.** Um dia em branco não é um dia de jejum, então ele fica fora do saldo da semana e da média de proteína.
- **Meta da época:** cada dia usa a meta válida naquela data (a mais recente com `valid_from` até o dia). Antes da primeira avaliação não há gasto calculado, e o saldo fica vazio.
- **Meta do dia × resultado:** o resumo mostra a meta de calorias (`calorie-target-by-goal`), quanto ainda dá para comer até a meta média e o saldo que a meta pede (gasto médio − meta). Na semana, soma o saldo pedido dos dias registrados, para mostrar "Meta: déficit X → Resultado: Y".
- **Peso estimado da semana:** saldo da semana ÷ 7.700 kcal/kg. É só uma estimativa (ver Hall, 2008, na regra `calorie-target-by-goal`); a balança é que confirma.
- **Modo acompanhamento:** o app não calcula gasto nem saldo; mostra o comido ao lado das metas do profissional.

## Regras em uso

| Regra                                 | Versão | O que calcula                                  | Valor                                                                                           | Para quem                                                                 | Fontes                                                                         | Código                                                                          |
| ------------------------------------- | ------ | ---------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| `bmr-mifflin-st-jeor`                 | v1     | Taxa metabólica basal (TMB), em kcal/dia       | Equação de Mifflin-St Jeor, com faixa de ±10%                                                   | Adultos saudáveis (estudo com pessoas de 19 a 78 anos)                    | Mifflin et al., 1990; Frankenfield et al., 2005                                | [`v1.ts`](../packages/core/src/rules/bmr-mifflin-st-jeor/v1.ts)                 |
| `protein-minimum-resistance-training` | v1     | Proteína mínima diária, em g/dia               | 1,6 g/kg/dia                                                                                    | Adultos saudáveis que fazem musculação                                    | Morton et al., 2018                                                            | [`v1.ts`](../packages/core/src/rules/protein-minimum-resistance-training/v1.ts) |
| `food-composition-uncertainty`        | v1     | Faixa das calorias e da proteína das refeições | ±10% em volta do valor da tabela                                                                | Refeições calculadas pela tabela de alimentos, com a quantidade em gramas | Levine et al., 1987                                                            | [`v1.ts`](../packages/core/src/rules/food-composition-uncertainty/v1.ts)        |
| `tdee-factorial`                      | v1     | Gasto energético diário (GET), em kcal/dia     | TMB × PAL da rotina + treinos em METs                                                           | Adultos saudáveis (METs medidos em pessoas de 19 a 59 anos)               | FAO/OMS/UNU, 2004; Herrmann et al., 2024                                       | [`v1.ts`](../packages/core/src/rules/tdee-factorial/v1.ts)                      |
| `calorie-target-by-goal`              | v1     | Meta de calorias por dia, pelo objetivo        | Perder: 0,5–1% do peso/semana; ganhar: +10–20%; recomposição: gasto −250 a gasto; manter: gasto | Adultos saudáveis (estudos com quem faz musculação)                       | Helms et al., 2014; Hall, 2008; Iraki et al., 2019; Vargas-Molina et al., 2026 | [`v1.ts`](../packages/core/src/rules/calorie-target-by-goal/v1.ts)              |

---

### `bmr-mifflin-st-jeor` — Taxa metabólica basal

**Fórmula (v1)**

- Homens: `10 × peso (kg) + 6,25 × altura (cm) − 5 × idade (anos) + 5`
- Mulheres: `10 × peso (kg) + 6,25 × altura (cm) − 5 × idade (anos) − 161`

**Margem de erro:** o app mostra a TMB como faixa **mín–média–máx**, com ±10% em volta do valor da equação. A revisão de Frankenfield et al. (2005) mostrou que a Mifflin-St Jeor é a equação que mais vezes acerta dentro de ±10% do valor medido em laboratório.

**Avisos:** quando a idade está fora de 19 a 78 anos (a população do estudo original), a regra devolve o aviso `AGE_OUTSIDE_STUDY_POPULATION`.

**Exemplos conferidos à mão (estão nos testes)**

| Pessoa                         | Cálculo                   | TMB (média)  | Faixa (±10%)         |
| ------------------------------ | ------------------------- | ------------ | -------------------- |
| Homem, 80 kg, 180 cm, 30 anos  | 800 + 1125 − 150 + 5      | 1780 kcal    | 1602 – 1958 kcal     |
| Mulher, 60 kg, 165 cm, 25 anos | 600 + 1031,25 − 125 − 161 | 1345,25 kcal | 1210,7 – 1479,8 kcal |

**Fontes**

- Mifflin MD, St Jeor ST, Hill LA, Scott BJ, Daugherty SA, Koh YO. A new predictive equation for resting energy expenditure in healthy individuals. _Am J Clin Nutr_. 1990;51(2):241-247. doi:[10.1093/ajcn/51.2.241](https://doi.org/10.1093/ajcn/51.2.241)
- Frankenfield D, Roth-Yousey L, Compher C. Comparison of predictive equations for resting metabolic rate in healthy nonobese and obese adults: a systematic review. _J Am Diet Assoc_. 2005;105(5):775-789. doi:[10.1016/j.jada.2005.02.005](https://doi.org/10.1016/j.jada.2005.02.005)

**Histórico**

| Versão | Data       | Mudança        |
| ------ | ---------- | -------------- |
| v1     | 01/12/2026 | Versão inicial |

---

### `protein-minimum-resistance-training` — Proteína mínima para quem faz musculação

**Valor (v1):** 1,6 g por kg de peso corporal por dia.

**Por quê:** a meta-análise de Morton et al. (2018), com 49 estudos e 1.863 participantes, mostrou que, acima de ~1,62 g/kg/dia de proteína total, não houve ganho adicional de massa livre de gordura com o treino de força. O app usa 1,6 g/kg/dia como **mínimo**.

**Exemplos (estão nos testes)**

| Peso    | Proteína mínima |
| ------- | --------------- |
| 62,5 kg | 100 g/dia       |
| 80 kg   | 128 g/dia       |
| 100 kg  | 160 g/dia       |

**Fontes**

- Morton RW, Murphy KT, McKellar SR, et al. A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains in muscle mass and strength in healthy adults. _Br J Sports Med_. 2018;52(6):376-384. doi:[10.1136/bjsports-2017-097608](https://doi.org/10.1136/bjsports-2017-097608)

**Histórico**

| Versão | Data       | Mudança        |
| ------ | ---------- | -------------- |
| v1     | 01/12/2026 | Versão inicial |

---

## Regras planejadas (ainda sem código)

Estas regras estão no README e ainda serão implementadas. As fontes abaixo são as indicadas no README e serão revisadas antes de virar código.

| Regra                                         | Valor previsto                                    | Fonte prevista                                                                                        |
| --------------------------------------------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Proteína em déficit calórico                  | 1,8–2,7 g/kg/dia (ou 2,3–3,1 g/kg de massa magra) | Helms et al., 2014 — doi:10.1123/ijsnem.2013-0054; doi:10.1080/17461391.2014.936325                   |
| Proteína alta em déficit preserva massa magra | 2,4 × 1,2 g/kg                                    | Longland et al., 2016 — doi:10.3945/ajcn.115.119339; Pasiakos et al., 2013 — doi:10.1096/fj.13-230227 |
| Proteína por refeição e posição geral         | 1,4–2,0 g/kg/dia; 20–40 g por refeição            | Jäger et al., 2017 — doi:10.1186/s12970-017-0177-8                                                    |
| Ritmo de perda para preservar músculo         | 0,5–1% do peso por semana                         | Helms et al., 2014 — doi:10.1186/1550-2783-11-20                                                      |
| Déficit conforme % de gordura                 | Mais gordura → déficit pode ser maior             | Aragon et al., 2017 (ISSN Position Stand)                                                             |
| Energia de 1 kg de gordura                    | ~7.700 kcal                                       | Valor de referência clássico (a revisar com modelos dinâmicos, ex.: Hall et al., 2011)                |
| Gasto energético total (GET)                  | TMB × fator de atividade                          | A definir                                                                                             |

**Casos que ainda serão pesquisados:** pessoas com obesidade (proteína por massa magra ou peso ajustado), mulheres, idosos, iniciantes × treinados, ganho de massa (superávit), limites mínimos de calorias e ritmos máximos seguros.

## Como adicionar ou mudar uma regra

1. Cadastrar a fonte em `packages/core/src/referencias.ts` (autor, ano, revista, DOI e para que é usada).
2. Criar o arquivo da regra em `packages/core/src/rules/<id>/v<N>.ts`, com o `meta` (id, versão, título, para quem vale e fontes).
3. Escrever os testes com exemplos conferidos à mão.
4. Registrar a regra em `packages/core/src/rules/index.ts`. **Nunca apagar versões antigas.**
5. Atualizar este documento: tabela "Regras em uso", seção da regra e histórico.

### `food-composition-uncertainty` — Margem de erro da tabela de alimentos

**Valor (v1):** as calorias e a proteína de cada refeição (e do dia) aparecem como faixa de **±10%** em volta do valor calculado pela tabela.

**Por quê:** a tabela (TACO) dá um valor médio por 100 g, mas o alimento de verdade varia (safra, marca, receita). Levine et al. (1987) pesaram a comida de 50 pacientes e compararam o cálculo pela tabela com a análise dos alimentos: a diferença média foi de **9,1% na energia** e **8,0% na proteína**. Chiplonkar & Agte (2007) acharam diferenças da mesma ordem no nível do dia (cerca de 8% na energia e 12% na proteína), o que confirma que ±10% é uma margem realista. Essa margem cobre só a tabela: errar o peso da porção (sem balança) aumenta o erro.

**Como é aplicada:** cada alimento é calculado pela quantidade (`kcal por 100 g × gramas ÷ 100`), os alimentos são somados e a faixa é aplicada no total. O arredondamento é feito só no fim: kcal inteiro, proteína com 1 casa.

**Modo de preparo:** por enquanto só é guardado. A TACO já tem entradas separadas para cru, cozido, grelhado e frito, então o valor vem do alimento escolhido. Somar o óleo de uma fritura, por exemplo, vai precisar de uma regra com fonte própria.

**Exemplos (estão nos testes)**

| Refeição                                        | Tabela          | Faixa (±10%)             |
| ----------------------------------------------- | --------------- | ------------------------ |
| 100 g de pão francês                            | 300 kcal, 8,0 g | 270–330 kcal, 7,2–8,8 g  |
| 200 g de arroz tipo 1 + 100 g de feijão carioca | 332 kcal, 9,8 g | 299–365 kcal, 8,8–10,8 g |

**Fontes**

- Levine JA, Madden AM, Morgan MY. Validation of a computer based system for assessing dietary intake. _Br Med J (Clin Res Ed)_. 1987;295(6594):369-372. doi:[10.1136/bmj.295.6594.369](https://doi.org/10.1136/bmj.295.6594.369)
- Chiplonkar SA, Agte VV. Extent of error in estimating nutrient intakes from food tables versus laboratory estimates of cooked foods. _Asia Pac J Clin Nutr_. 2007;16(2):227-239. (fonte complementar)

**Histórico**

| Versão | Data       | Mudança        |
| ------ | ---------- | -------------- |
| v1     | 02/12/2026 | Versão inicial |

---

### `tdee-factorial` — Gasto energético diário (GET)

**Método (v1):** fatorial, em duas partes somadas.

1. **Rotina, sem os treinos:** `TMB × PAL`. O PAL (nível de atividade física) vem da Tabela 5.3 do relatório da FAO/OMS/UNU (2004):

   | Rotina no app                 | Categoria da FAO             | PAL       | Média usada |
   | ----------------------------- | ---------------------------- | --------- | ----------- |
   | Maior parte do tempo sentado  | Sedentária ou atividade leve | 1,40–1,69 | 1,545       |
   | Parte do dia em pé ou andando | Ativa ou moderadamente ativa | 1,70–1,99 | 1,845       |
   | Muito ativo (trabalho pesado) | Vigorosa ou muito ativa      | 2,00–2,40 | 2,20        |

2. **Treinos:** gasto líquido pelo 2024 Adult Compendium of Physical Activities: `(MET − 1) × peso (kg) × horas por semana ÷ 7`. Tira 1 MET porque o repouso já está contado na TMB.

   | Treino     | MET (mín–máx) | Média usada | Atividades do Compendium                                                    |
   | ---------- | ------------- | ----------- | --------------------------------------------------------------------------- |
   | Musculação | 3,5–6,0       | 4,75        | 02054 (várias séries de 8–15 repetições) a 02050 (vigoroso, fisiculturismo) |
   | Cardio     | 5,0–9,0       | 7,0         | 02048 (elíptico, moderado) a 02049 (elíptico, vigoroso)                     |
   | Esporte    | 3,0–9,5       | 6,25        | 15720 (vôlei recreativo) a 15605 (futebol competitivo)                      |

**Faixa:** o mínimo usa a TMB mínima, o PAL mínimo e o MET mínimo; o máximo usa os máximos. A faixa fica larga de propósito, porque junta três incertezas (TMB, rotina e intensidade do treino). A média é o ponto do meio de cada faixa. Na Fase 7, o gasto adaptativo (com o peso real ao longo das semanas) vai estreitar essa faixa.

**Por que não contar o treino duas vezes:** a FAO diz que uma hora de exercício moderado a vigoroso por dia leva uma pessoa sedentária (PAL ~1,55) para a categoria moderadamente ativa (~1,75). Por isso a rotina é escolhida **sem os treinos**, e eles entram separados.

**Avisos:** quem treina e tem mais de 59 anos recebe `AGE_OUTSIDE_STUDY_POPULATION`, porque o Compendium 2024 para adultos tirou os dados de pessoas com 60 anos ou mais (existe um Compendium próprio para idosos, que pode virar uma versão nova da regra).

**Exemplo (está nos testes):** homem, 80 kg, 180 cm, 30 anos, maior parte do tempo sentado, musculação 4x por semana de 60 min.

| Parte                  | Mínimo                   | Média                     | Máximo                   |
| ---------------------- | ------------------------ | ------------------------- | ------------------------ |
| TMB                    | 1602                     | 1780                      | 1958                     |
| Rotina (TMB × PAL)     | 1602 × 1,40 = 2242,8     | 1780 × 1,545 = 2750,1     | 1958 × 1,69 = 3309,0     |
| Musculação (por dia)   | 2,5 × 80 × 4 ÷ 7 = 114,3 | 3,75 × 80 × 4 ÷ 7 = 171,4 | 5,0 × 80 × 4 ÷ 7 = 228,6 |
| **Gasto do dia (GET)** | **≈ 2357 kcal**          | **≈ 2922 kcal**           | **≈ 3538 kcal**          |

**Fontes**

- FAO, WHO, UNU. _Human energy requirements: report of a Joint FAO/WHO/UNU Expert Consultation_. FAO Food and Nutrition Technical Report Series 1. Roma: FAO; 2004. Seção 5.3, Tabela 5.3. <https://www.fao.org/4/y5686e/y5686e00.htm>
- Herrmann SD, Willis EA, Ainsworth BE, et al. 2024 Adult Compendium of Physical Activities: a third update of the energy costs of human activities. _J Sport Health Sci_. 2024;13(1):6-12. doi:[10.1016/j.jshs.2023.10.010](https://doi.org/10.1016/j.jshs.2023.10.010) — valores em <https://pacompendium.com>

**Histórico**

| Versão | Data       | Mudança        |
| ------ | ---------- | -------------- |
| v1     | 02/12/2026 | Versão inicial |

---

### `calorie-target-by-goal` — Meta de calorias por objetivo

**Valor (v1):** parte do gasto do dia médio (`tdee-factorial`) e aplica o que o estudo de cada objetivo recomenda.

| Objetivo       | Meta de calorias por dia                                    | Fonte                          |
| -------------- | ----------------------------------------------------------- | ------------------------------ |
| Perder gordura | Gasto − déficit para perder **0,5 a 1% do peso por semana** | Helms et al., 2014; Hall, 2008 |
| Ganhar massa   | Gasto **+10 a 20%**                                         | Iraki et al., 2019             |
| Recomposição   | Do gasto até **250 kcal abaixo** dele                       | Vargas-Molina et al., 2026     |
| Manter         | O próprio gasto                                             | —                              |

**Déficit para perder gordura:** `% do peso × peso (kg) × 7.700 kcal/kg ÷ 7 dias`. Helms et al. (2014) recomendam perder cerca de 0,5 a 1% do peso por semana para preservar o músculo. A conversão usa a regra clássica de ~7.700 kcal por kg. Hall (2008) mostrou que essa regra funciona bem para quem tem mais gordura (acima de ~30 kg de gordura), mas superestima o déficit necessário para quem tem pouca. Por isso o app trata a perda prevista como estimativa: o gasto adaptativo da Fase 7 vai corrigir a meta pelo peso real.

**Ganhar massa:** Iraki et al. (2019) recomendam um superávit de ~10 a 20%, mirando ganhar 0,25 a 0,5% do peso por semana (quem já treina há anos deve ficar no lado mais baixo).

**Recomposição:** Vargas-Molina et al. (2026) compararam, em quem já treinava musculação, comer no nível do gasto e um déficit moderado de 250 kcal/dia, ambos com proteína alta (2,5 g/kg/dia). Os dois grupos perderam gordura e ganharam massa magra. A faixa do app vai de um ao outro.

**O que a faixa significa aqui:** nas outras regras, a faixa é incerteza. Nesta, é a margem que o estudo recomenda (ex.: perder mais devagar ou mais rápido), sempre em volta do gasto médio. A incerteza do gasto aparece no saldo do dia.

**Exemplo (está nos testes):** homem, 80 kg, gasto médio ≈ 2.921,5 kcal, quer perder gordura.

| Ritmo               | Perda por semana | Déficit por dia            | Meta de calorias |
| ------------------- | ---------------- | -------------------------- | ---------------- |
| 0,5% (mais devagar) | 0,4 kg           | 0,4 × 7.700 ÷ 7 = 440 kcal | ≈ 2.482 kcal     |
| 0,75% (média)       | 0,6 kg           | 660 kcal                   | ≈ 2.262 kcal     |
| 1% (mais rápido)    | 0,8 kg           | 880 kcal                   | ≈ 2.042 kcal     |

**Ainda não coberto (próximas versões):** um piso de segurança para metas muito baixas e o ajuste por % de gordura (Aragon et al., 2017). Os dois precisam de fonte própria.

**Fontes**

- Helms ER, Aragon AA, Fitschen PJ. Evidence-based recommendations for natural bodybuilding contest preparation: nutrition and supplementation. _J Int Soc Sports Nutr_. 2014;11:20. doi:[10.1186/1550-2783-11-20](https://doi.org/10.1186/1550-2783-11-20)
- Hall KD. What is the required energy deficit per unit weight loss? _Int J Obes_. 2008;32(3):573-576. doi:[10.1038/sj.ijo.0803720](https://doi.org/10.1038/sj.ijo.0803720)
- Iraki J, Fitschen P, Espinar S, Helms E. Nutrition recommendations for bodybuilders in the off-season: a narrative review. _Sports_. 2019;7(7):154. doi:[10.3390/sports7070154](https://doi.org/10.3390/sports7070154)
- Vargas-Molina S, et al. Comparison of two nutritional protocols in body re-composition of resistance-trained participants. _Eur J Appl Physiol_. 2026;126:4019-4030. doi:[10.1007/s00421-026-06209-6](https://doi.org/10.1007/s00421-026-06209-6)

**Histórico**

| Versão | Data       | Mudança        |
| ------ | ---------- | -------------- |
| v1     | 02/12/2026 | Versão inicial |

---
