/**
 * Cores do MacroBR, tiradas do protótipo das telas (temas claro e escuro).
 * Verde = proteína e ações principais; laranja = calorias.
 */
export const colors = {
  light: {
    background: '#F6F7F4',
    surface: '#FFFFFF',
    surfaceMuted: '#F6F7F4',
    border: '#DDE3DE',
    track: '#EEF1EE',
    text: '#16201A',
    textMuted: '#5B665F',
    primary: '#1E6B47',
    primaryStrong: '#14502F',
    primarySoft: '#E3F0E8',
    onPrimary: '#FFFFFF',
    calories: '#C2410C',
    caloriesSoft: '#F6DDBF',
    danger: '#B42318',
  },
  dark: {
    background: '#111714',
    surface: '#1A221D',
    surfaceMuted: '#111714',
    border: '#2C3830',
    track: '#26302A',
    text: '#E8EEEA',
    textMuted: '#A3AEA7',
    primary: '#5CC08A',
    primaryStrong: '#A8E0C0',
    primarySoft: '#1F3328',
    onPrimary: '#0B120E',
    calories: '#F29A5B',
    caloriesSoft: '#5A3E24',
    danger: '#F97066',
  },
} as const;

export type ColorScheme = keyof typeof colors;
export type Palette = { [K in keyof (typeof colors)['light']]: string };
