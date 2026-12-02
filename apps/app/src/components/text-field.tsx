import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { usePalette } from '@/theme/use-palette';

interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  error?: string;
  hint?: string;
}

/** Campo de texto com rótulo, dica e mensagem de erro embaixo. */
export function TextField({ label, error, hint, ...input }: TextFieldProps) {
  const palette = usePalette();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={palette.textMuted}
        style={[
          styles.input,
          {
            color: palette.text,
            backgroundColor: palette.surface,
            borderColor: error ? palette.danger : palette.border,
          },
        ]}
        {...input}
      />
      {error ? (
        <Text accessibilityLiveRegion="polite" style={[styles.small, { color: palette.danger }]}>
          {error}
        </Text>
      ) : hint ? (
        <Text style={[styles.small, { color: palette.textMuted }]}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: '600' },
  input: { height: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, fontSize: 16 },
  small: { fontSize: 13 },
});
