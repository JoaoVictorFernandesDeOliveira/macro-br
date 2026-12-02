import { Text } from 'react-native';
import { usePalette } from '@/theme/use-palette';
import { Card } from './card';

/** Aviso de tela que ainda vai ser construída, dizendo em qual etapa ela chega. */
export function ComingSoon({ what, pr }: { what: string; pr: string }) {
  const palette = usePalette();
  return (
    <Card label="Em construção">
      <Text style={{ color: palette.text, fontSize: 15 }}>{what}</Text>
      <Text style={{ color: palette.textMuted, fontSize: 13 }}>Chega na {pr}.</Text>
    </Card>
  );
}
