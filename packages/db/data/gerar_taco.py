"""
Gera packages/db/data/taco-4ed-2011.json a partir da planilha original da TACO.

Fonte: Tabela Brasileira de Composição de Alimentos (TACO), 4ª edição revisada e ampliada.
NEPA/UNICAMP, 2011. "É permitida a reprodução parcial ou total desta obra, desde que citada a fonte."
Planilha: original-Taco_4a_edicao_2011.xls (site do NEPA/UNICAMP),
SHA-256 b7369a767b14bfe06ff9973957c140b266f9bb7932f870481ef2d99ba0a15ace

Uso: python3 gerar_taco.py caminho/original-Taco_4a_edicao_2011.xls
Requer: pip install xlrd

Regras de tratamento (iguais ao docs/fontes-de-dados.md):
- Energia (kcal) arredondada para inteiro e proteína para 1 casa decimal, meio para cima,
  como na tabela publicada (12,35 -> 12,4).
- "Tr" (traço, valor não relevante) = 0.
- Proteína "NA" (não se aplica, ex.: óleos) ou vazia (aguardente) = 0.
- Sal (energia e proteína "NA") = 0 kcal e 0 g.
- Números de nota de rodapé no fim do nome são removidos ("Cana, aguardente 1" -> "Cana, aguardente").
- Alimentos marcados com "*" (amostras sendo reavaliadas pela TACO) ficam de fora.
"""

import json
import re
import sys
from decimal import ROUND_HALF_UP, Decimal

import xlrd

FORA = []
NOTA_DE_RODAPE = re.compile(r'\s\d+$')


def arredondar(valor, casas):
    """Arredonda meio para cima (12,35 -> 12,4), como na tabela publicada pela TACO."""
    passo = Decimal(1).scaleb(-casas)
    resultado = Decimal(str(valor)).quantize(passo, rounding=ROUND_HALF_UP)
    return int(resultado) if casas == 0 else float(resultado)


def numero(valor, campo, alimento):
    if isinstance(valor, float):
        return valor
    texto = str(valor).strip()
    if texto in ('Tr', 'NA', ''):
        return 0.0
    if texto == '*':
        return None
    raise ValueError(f'Valor inesperado em {alimento} ({campo}): {valor!r}')


def main(caminho):
    planilha = xlrd.open_workbook(caminho).sheet_by_index(0)
    alimentos = []
    categoria = None
    for linha in range(3, planilha.nrows):
        n = planilha.cell_value(linha, 0)
        nome = re.sub(r'\s+', ' ', str(planilha.cell_value(linha, 1))).strip()
        # Tira o número de nota de rodapé do fim do nome (ex.: "Cana, aguardente 1").
        nome = NOTA_DE_RODAPE.sub('', nome)
        if isinstance(n, float) and nome:
            kcal = numero(planilha.cell_value(linha, 3), 'kcal', nome)
            proteina = numero(planilha.cell_value(linha, 5), 'proteína', nome)
            if kcal is None or proteina is None:
                FORA.append(f'{int(n)} {nome}')
                continue
            alimentos.append(
                {
                    'numero': int(n),
                    'nome': nome,
                    'categoria': categoria,
                    'kcalPor100g': arredondar(kcal, 0),
                    'proteinaPor100g': arredondar(proteina, 1),
                }
            )
        elif isinstance(n, str) and n.strip() and not nome and 'Número' not in n and 'Alimento' not in n:
            categoria = n.strip()

    saida = {
        'fonte': 'Tabela Brasileira de Composição de Alimentos (TACO), 4ª edição revisada e ampliada. NEPA/UNICAMP, 2011.',
        'unidade': 'por 100 g de parte comestível',
        'foraDaBase': FORA,
        'alimentos': alimentos,
    }
    with open('taco-4ed-2011.json', 'w', encoding='utf-8') as arquivo:
        json.dump(saida, arquivo, ensure_ascii=False, indent=1)
        arquivo.write('\n')
    print(f'{len(alimentos)} alimentos; fora da base: {FORA}')


if __name__ == '__main__':
    main(sys.argv[1])
