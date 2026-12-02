import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { usePalette } from '@/theme/use-palette';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  loading?: boolean;
}

/** Botão do app: verde cheio (principal) ou com borda (secundário). */
export function Button({ title, onPress, variant = 'primary', loading = false }: ButtonProps) {
  const palette = usePalette();
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy: loading, disabled: loading }}
      disabled={loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: primary ? palette.primary : 'transparent',
          borderColor: palette.primary,
          opacity: pressed || loading ? 0.8 : 1,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={primary ? palette.onPrimary : palette.primary} />
      ) : (
        <Text style={[styles.title, { color: primary ? palette.onPrimary : palette.primary }]}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  title: { fontSize: 16, fontWeight: '600' },
});
