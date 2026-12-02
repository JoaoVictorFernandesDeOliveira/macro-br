import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { usePalette } from '@/theme/use-palette';

interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Texto do aceite. Pode ter links (Termos, Política) dentro. */
  children: ReactNode;
  error?: string;
}

/** Caixa de marcar. Começa desmarcada: o aceite precisa ser um ato da pessoa (LGPD). */
export function Checkbox({ checked, onChange, children, error }: CheckboxProps) {
  const palette = usePalette();
  return (
    <View style={styles.wrapper}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        onPress={() => onChange(!checked)}
        style={styles.row}
      >
        <View
          style={[
            styles.box,
            {
              borderColor: error ? palette.danger : palette.primary,
              backgroundColor: checked ? palette.primary : palette.surface,
            },
          ]}
        >
          {checked ? <Text style={[styles.mark, { color: palette.onPrimary }]}>✓</Text> : null}
        </View>
        <Text style={[styles.text, { color: palette.text }]}>{children}</Text>
      </Pressable>
      {error ? <Text style={[styles.error, { color: palette.danger }]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 4 },
  row: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', paddingVertical: 4 },
  box: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  mark: { fontSize: 15, fontWeight: '700', lineHeight: 18 },
  text: { flex: 1, fontSize: 14, lineHeight: 20 },
  error: { fontSize: 13, marginLeft: 36 },
});
