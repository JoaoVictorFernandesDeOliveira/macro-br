import { StyleSheet, Text, View } from 'react-native';
import type { LegalDocument } from '@/legal/types';
import { usePalette } from '@/theme/use-palette';
import { Screen } from './screen';

/** Mostra os Termos ou a Política, com a versão e a data. */
export function LegalDocumentView({ document }: { document: LegalDocument }) {
  const palette = usePalette();
  return (
    <Screen title={document.title} subtitle={`Versão de ${document.updatedAt}`}>
      {document.sections.map((section) => (
        <View key={section.title} style={styles.section}>
          <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>
            {section.title}
          </Text>
          {section.paragraphs.map((paragraph) => (
            <Text key={paragraph} style={[styles.paragraph, { color: palette.text }]}>
              {paragraph}
            </Text>
          ))}
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: 6 },
  heading: { fontSize: 16, fontWeight: '700' },
  paragraph: { fontSize: 15, lineHeight: 22 },
});
