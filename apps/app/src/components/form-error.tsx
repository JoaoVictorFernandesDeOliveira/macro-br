import { StyleSheet, Text, View } from 'react-native';
import { usePalette } from '@/theme/use-palette';

/** Erro geral do formulário (ex.: senha errada, sem internet). */
export function FormError({ message }: { message: string | null }) {
  const palette = usePalette();
  if (!message) return null;
  return (
    <View
      accessibilityRole="alert"
      style={[styles.box, { borderColor: palette.danger, backgroundColor: palette.surface }]}
    >
      <Text style={{ color: palette.danger, fontSize: 14 }}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderRadius: 12, padding: 12 },
});
