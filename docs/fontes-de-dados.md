# Fontes de dados de alimentos

Cada alimento no banco guarda a **fonte** (`source`) e os valores **por 100 g**. A API devolve a citação junto (`citation`), para o app mostrar de onde veio o número.

## TACO — Tabela Brasileira de Composição de Alimentos

- **Citação:** Tabela Brasileira de Composição de Alimentos (TACO), 4ª edição revisada e ampliada. NEPA/UNICAMP, 2011.
- **Licença:** a própria tabela permite a reprodução total ou parcial, desde que a fonte seja citada.
- **Arquivo original:** planilha XLS publicada pelo NEPA/UNICAMP (SHA-256 `b7369a76…ace`, conferido no script).
- **Arquivo no projeto:** [`packages/db/data/taco-4ed-2011.json`](../packages/db/data/taco-4ed-2011.json), gerado por [`gerar_taco.py`](../packages/db/data/gerar_taco.py).
- **Id no banco:** `taco:<número na tabela>` (ex.: `taco:53` = Pão, trigo, francês).

### O que é importado

Por enquanto só **energia (kcal)** e **proteína (g)**, que são o foco do app. Outros nutrientes podem entrar depois sem mudar a estrutura.

Regras da conversão (as mesmas do PDF oficial):

| Na planilha                                 | No projeto                                                                                                                  |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Número com decimais                         | Arredondado "para cima no meio" (half-up): kcal inteiro, proteína com 1 casa. Foi conferido contra o PDF nos 593 alimentos. |
| `Tr` (traço), `NA` (não se aplica) ou vazio | `0`                                                                                                                         |
| Número de nota no fim do nome               | Removido (ex.: "Cana, aguardente 1" → "Cana, aguardente")                                                                   |
| `*` (amostra em reavaliação)                | Alimento **fora** da base                                                                                                   |

### Alimentos que ficaram de fora

A TACO marca estes 4 itens como "em reavaliação", sem valores publicados:

| Nº  | Alimento                       |
| --- | ------------------------------ |
| 450 | Iogurte, sabor abacaxi         |
| 457 | Leite, de vaca, desnatado, UHT |
| 458 | Leite, de vaca, integral       |
| 591 | Coco, verde, cru               |

Eles devem voltar com a **TBCA** (próxima base a importar) ou podem ser cadastrados pelo usuário como alimento próprio.

### Margem de erro

A TACO publica **um valor médio** por alimento. A faixa mín–máx de cada refeição será calculada na etapa de refeições, com fonte própria para a variação (modo de preparo, tamanho da porção e erro de estimativa), seguindo a regra do projeto de que nada entra sem fonte.

## Busca

A busca ignora acento, maiúscula e pontuação (coluna `search_name`), exige **todas** as palavras digitadas, em qualquer ordem, e mostra os alimentos públicos mais os alimentos próprios do usuário logado. Ex.: `pao frances` acha "Pão, trigo, francês".
