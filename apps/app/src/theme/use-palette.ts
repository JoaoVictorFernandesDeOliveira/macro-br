import { useColorScheme } from 'react-native';
import { colors, type Palette } from './colors';

/** Cores do tema atual (segue o claro/escuro do aparelho ou do navegador). */
export function usePalette(): Palette {
  return colors[useColorScheme() === 'dark' ? 'dark' : 'light'];
}
