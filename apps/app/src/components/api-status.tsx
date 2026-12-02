import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { API_URL, checkHealth } from '@/lib/api';
import { usePalette } from '@/theme/use-palette';
import { Card } from './card';

type Status = 'checking' | 'online' | 'offline';

/** Mostra se o app consegue falar com a API. Some quando as telas de verdade chegarem. */
export function ApiStatus() {
  const palette = usePalette();
  const [status, setStatus] = useState<Status>('checking');

  function check() {
    setStatus('checking');
    checkHealth()
      .then(() => setStatus('online'))
      .catch(() => setStatus('offline'));
  }

  useEffect(check, []);

  return (
    <Card label="Conexão com a API">
      <View style={styles.row}>
        {status === 'checking' ? (
          <ActivityIndicator color={palette.primary} />
        ) : (
          <View
            style={[
              styles.dot,
              { backgroundColor: status === 'online' ? palette.primary : palette.danger },
            ]}
          />
        )}
        <Text style={[styles.status, { color: palette.text }]}>
          {status === 'checking'
            ? 'Conferindo…'
            : status === 'online'
              ? 'Conectado'
              : 'Sem conexão'}
        </Text>
      </View>
      <Text style={{ color: palette.textMuted, fontSize: 13 }}>{API_URL}</Text>
      {status === 'offline' ? (
        <>
          <Text style={{ color: palette.textMuted, fontSize: 13 }}>
            Confira se a API está rodando (pnpm dev, na pasta do projeto).
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={check}
            style={[styles.button, { borderColor: palette.primary }]}
          >
            <Text style={{ color: palette.primary, fontWeight: '600' }}>Tentar de novo</Text>
          </Pressable>
        </>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  status: { fontSize: 20, fontWeight: '700' },
  button: {
    alignSelf: 'flex-start',
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 22,
    borderWidth: 1,
    justifyContent: 'center',
  },
});
