import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { usePalette } from '@/theme/use-palette';

interface ScreenProps {
  title: string;
  /** Linha pequena acima do título (ex.: a data). */
  subtitle?: string;
  children: ReactNode;
}

/** Estrutura de toda tela: cabeçalho com título e conteúdo com rolagem. */
export function Screen({ title, subtitle, children }: ScreenProps) {
  const palette = usePalette();
  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: palette.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          {subtitle ? (
            <Text style={[styles.subtitle, { color: palette.textMuted }]}>{subtitle}</Text>
          ) : null}
          <Text accessibilityRole="header" style={[styles.title, { color: palette.text }]}>
            {title}
          </Text>
        </View>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 14,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  header: { paddingTop: 28, paddingBottom: 12, gap: 2 },
  subtitle: { fontSize: 13 },
  title: { fontSize: 28, fontWeight: '700' },
});
