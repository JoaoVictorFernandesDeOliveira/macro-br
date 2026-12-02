/**
 * Todas as fontes científicas usadas pelas regras de cálculo do MacroBR.
 *
 * Regra do projeto: nenhuma regra de cálculo entra no código sem uma fonte cadastrada aqui.
 * Cada regra aponta para os ids deste arquivo, e os testes garantem que todo id existe.
 */

export interface Reference {
  /** Autores no formato "Sobrenome AB, Sobrenome CD, et al." */
  readonly authors: string;
  readonly year: number;
  readonly title: string;
  readonly journal: string;
  /** Volume, número e páginas, como aparecem na citação. */
  readonly citation: string;
  /** DOI sem o prefixo https://doi.org/ (quando a fonte tem DOI). */
  readonly doi?: string;
  /** Endereço oficial, para fontes sem DOI (ex.: relatórios da FAO/OMS). */
  readonly url?: string;
  /** O que o MacroBR usa deste estudo, em português. */
  readonly usedFor: string;
}

export const references = {
  mifflin1990: {
    authors: 'Mifflin MD, St Jeor ST, Hill LA, Scott BJ, Daugherty SA, Koh YO',
    year: 1990,
    title: 'A new predictive equation for resting energy expenditure in healthy individuals',
    journal: 'The American Journal of Clinical Nutrition',
    citation: '51(2):241-247',
    doi: '10.1093/ajcn/51.2.241',
    usedFor:
      'Equação da taxa metabólica basal (TMB) por sexo, peso, altura e idade. ' +
      'Derivada de 498 adultos saudáveis de 19 a 78 anos, com peso normal e com obesidade.',
  },
  frankenfield2005: {
    authors: 'Frankenfield D, Roth-Yousey L, Compher C',
    year: 2005,
    title:
      'Comparison of predictive equations for resting metabolic rate in healthy nonobese and obese adults: a systematic review',
    journal: 'Journal of the American Dietetic Association',
    citation: '105(5):775-789',
    doi: '10.1016/j.jada.2005.02.005',
    usedFor:
      'Margem de erro da TMB. A revisão mostra que a Mifflin-St Jeor é a equação que mais acerta ' +
      'dentro de ±10% do valor medido, por isso o app mostra a TMB como faixa de ±10%.',
  },
  morton2018: {
    authors: 'Morton RW, Murphy KT, McKellar SR, et al.',
    year: 2018,
    title:
      'A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains in muscle mass and strength in healthy adults',
    journal: 'British Journal of Sports Medicine',
    citation: '52(6):376-384',
    doi: '10.1136/bjsports-2017-097608',
    usedFor:
      'Proteína mínima para quem faz musculação: acima de ~1,62 g/kg/dia não houve ganho adicional ' +
      'de massa livre de gordura. O app usa 1,6 g/kg/dia como mínimo.',
  },
  levine1987: {
    authors: 'Levine JA, Madden AM, Morgan MY',
    year: 1987,
    title: 'Validation of a computer based system for assessing dietary intake',
    journal: 'British Medical Journal (Clinical Research Ed.)',
    citation: '295(6594):369-372',
    doi: '10.1136/bmj.295.6594.369',
    usedFor:
      'Margem de erro da tabela de alimentos. Mesmo com a comida pesada, o cálculo pela tabela ' +
      'diferiu da análise do alimento em 9,1% na energia e 8,0% na proteína. Por isso o app mostra ' +
      'calorias e proteína das refeições como faixa de ±10%.',
  },
  faoWhoUnu2004: {
    authors: 'FAO, WHO, UNU',
    year: 2004,
    title: 'Human energy requirements: report of a Joint FAO/WHO/UNU Expert Consultation',
    journal: 'FAO Food and Nutrition Technical Report Series',
    citation: '1. Roma: FAO; 2004. Seção 5.3, Tabela 5.3',
    url: 'https://www.fao.org/4/y5686e/y5686e00.htm',
    usedFor:
      'Nível de atividade física (PAL) da rotina: sedentária 1,40–1,69; ativa 1,70–1,99; ' +
      'muito ativa 2,00–2,40. O gasto do dia sem os treinos é TMB × PAL.',
  },
  herrmann2024: {
    authors: 'Herrmann SD, Willis EA, Ainsworth BE, et al.',
    year: 2024,
    title:
      '2024 Adult Compendium of Physical Activities: a third update of the energy costs of human activities',
    journal: 'Journal of Sport and Health Science',
    citation: '13(1):6-12',
    doi: '10.1016/j.jshs.2023.10.010',
    usedFor:
      'Gasto dos treinos em METs (musculação, cardio e esporte). Medido em adultos de 19 a 59 anos.',
  },
  helms2014: {
    authors: 'Helms ER, Aragon AA, Fitschen PJ',
    year: 2014,
    title:
      'Evidence-based recommendations for natural bodybuilding contest preparation: nutrition and supplementation',
    journal: 'Journal of the International Society of Sports Nutrition',
    citation: '11:20',
    doi: '10.1186/1550-2783-11-20',
    usedFor:
      'Ritmo de perda de peso: 0,5 a 1% do peso por semana para preservar o músculo. ' +
      'Define o déficit da meta de calorias para quem quer perder gordura.',
  },
  iraki2019: {
    authors: 'Iraki J, Fitschen P, Espinar S, Helms E',
    year: 2019,
    title: 'Nutrition recommendations for bodybuilders in the off-season: a narrative review',
    journal: 'Sports',
    citation: '7(7):154',
    doi: '10.3390/sports7070154',
    usedFor:
      'Superávit para ganhar massa: cerca de 10 a 20% acima do gasto, mirando ganhar ' +
      '0,25 a 0,5% do peso por semana.',
  },
  vargasMolina2026: {
    authors: 'Vargas-Molina S, et al.',
    year: 2026,
    title:
      'Comparison of two nutritional protocols in body re-composition of resistance-trained participants',
    journal: 'European Journal of Applied Physiology',
    citation: '126:4019-4030',
    doi: '10.1007/s00421-026-06209-6',
    usedFor:
      'Recomposição corporal: tanto comer no nível do gasto quanto um déficit moderado de ' +
      '250 kcal/dia, com proteína alta e musculação, levaram a perder gordura e ganhar massa magra.',
  },
  hall2008: {
    authors: 'Hall KD',
    year: 2008,
    title: 'What is the required energy deficit per unit weight loss?',
    journal: 'International Journal of Obesity',
    citation: '32(3):573-576',
    doi: '10.1038/sj.ijo.0803720',
    usedFor:
      'Energia de 1 kg de peso perdido: a regra clássica de ~7.700 kcal/kg (3.500 kcal por libra). ' +
      'Hall mostra que ela vale bem para quem tem mais gordura e superestima o déficit necessário ' +
      'para quem tem pouca, por isso o app a usa só como estimativa.',
  },
} as const satisfies Record<string, Reference>;

export type ReferenceId = keyof typeof references;

/** Monta a citação em texto, pronta para a tela "Por que esse valor?". */
export function formatReference(id: ReferenceId): string {
  const ref = references[id];
  const base = `${ref.authors}. ${ref.title}. ${ref.journal}. ${ref.year};${ref.citation}.`;
  if ('doi' in ref) return `${base} doi:${ref.doi}`;
  return `${base} ${ref.url}`;
}
