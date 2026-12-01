# 0003 — Regras de cálculo versionadas e com fonte

- **Status:** Aceita
- **Data:** 01/12/2026

## Contexto

As regras de cálculo do MacroBR (TMB, proteína, déficit, ritmo de perda) vêm de estudos científicos e **vão mudar com o tempo**: estudos novos, ajuste de coeficiente, regras novas por perfil.

O app mostra semanas antigas com a **meta da época** ao lado do resultado. Se uma regra mudar e o app recalcular o passado com a regra nova, o histórico fica errado: a meta mostrada não seria a meta que a pessoa tinha naquela semana.

Além disso, a regra do projeto é que nenhuma regra de cálculo existe sem fonte.

## Decisão

- Cada regra tem **id, versão e fontes** (ex.: `bmr-mifflin-st-jeor@v1` → Mifflin et al., 1990).
- As regras são **funções puras** em `packages/core/src/rules/<id>/v<N>.ts`, sem acesso a banco nem a tela.
- Mudar uma regra = criar uma **nova versão**. A versão antiga nunca é apagada nem editada.
- Toda regra devolve qual id e versão gerou o resultado, e o banco guarda isso junto com cada meta.
- As fontes ficam em `packages/core/src/referencias.ts`, e os testes garantem que toda regra aponta para uma fonte cadastrada.
- Resultados com incerteza são devolvidos como faixa **mín–média–máx**.

## Alternativas consideradas

- **Uma função por regra, editada quando muda:** mais simples, mas apaga o passado. O histórico seria recalculado com a regra nova.
- **Salvar só o valor da meta no banco, sem a versão:** preserva o número, mas não dá para explicar de onde ele veio nem mostrar a fonte daquela época.
- **Coeficientes num arquivo de configuração:** facilita trocar números, mas mistura regras diferentes e dificulta testar e versionar cada uma.

## Consequências

- O histórico continua correto mesmo depois de mudar uma regra.
- A tela "Por que esse valor?" sempre consegue mostrar a fonte da regra que gerou cada número.
- Os testes travam o comportamento de cada versão: uma mudança acidental faz o CI falhar.
- O código acumula versões antigas, o que é intencional.
