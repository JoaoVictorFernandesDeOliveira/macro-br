import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ApiStatus } from '@/components/api-status';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ComingSoon } from '@/components/coming-soon';
import { FormError } from '@/components/form-error';
import { Screen } from '@/components/screen';
import { useAuth } from '@/features/auth/auth-context';
import { errorMessage } from '@/lib/errors';
import { usePalette } from '@/theme/use-palette';

export default function ProfileScreen() {
  const palette = usePalette();
  const { state, signOut } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function leave() {
    setError(null);
    setLoading(true);
    try {
      await signOut();
    } catch (e) {
      setError(errorMessage(e));
      setLoading(false);
    }
  }

  const user = state.user;
  return (
    <Screen title="Perfil">
      <Card label="Sua conta">
        {user?.name ? (
          <Text style={[styles.name, { color: palette.text }]}>{user.name}</Text>
        ) : null}
        <Text style={{ color: palette.textMuted, fontSize: 15 }}>{user?.email}</Text>
      </Card>
      <ComingSoon
        what="Avaliação, metas com as fontes, exportar dados e excluir a conta."
        pr="etapa da avaliação e das configurações"
      />
      <View style={styles.links}>
        <Link href="/termos" style={{ color: palette.primary, fontSize: 15 }}>
          Termos de Uso
        </Link>
        <Link href="/privacidade" style={{ color: palette.primary, fontSize: 15 }}>
          Política de Privacidade
        </Link>
      </View>
      <FormError message={error} />
      <Button title="Sair" variant="secondary" onPress={leave} loading={loading} />
      <ApiStatus />
    </Screen>
  );
}

const styles = StyleSheet.create({
  name: { fontSize: 20, fontWeight: '700' },
  links: { flexDirection: 'row', gap: 20, justifyContent: 'center' },
});
