import { loginSchema } from '@macro-br/contracts';
import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/button';
import { FormError } from '@/components/form-error';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { useAuth } from '@/features/auth/auth-context';
import { errorMessage } from '@/lib/errors';
import { fieldErrors } from '@/lib/validation';
import { usePalette } from '@/theme/use-palette';

export default function SignInScreen() {
  const palette = usePalette();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit() {
    setFormError(null);
    const { data, errors: invalid } = fieldErrors(loginSchema, { email: email.trim(), password });
    setErrors(invalid ?? {});
    if (!data) return;

    setLoading(true);
    try {
      await signIn(data);
    } catch (error) {
      setFormError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen title="Entrar" subtitle="MacroBR">
      <View style={styles.form}>
        <TextField
          label="E-mail"
          value={email}
          onChangeText={setEmail}
          error={errors.email}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          inputMode="email"
        />
        <TextField
          label="Senha"
          value={password}
          onChangeText={setPassword}
          error={errors.password}
          secureTextEntry
          autoComplete="current-password"
          onSubmitEditing={submit}
        />
        <FormError message={formError} />
        <Button title="Entrar" onPress={submit} loading={loading} />
      </View>
      <Text style={[styles.footer, { color: palette.textMuted }]}>
        Ainda não tem conta?{' '}
        <Link href="/cadastro" style={{ color: palette.primary, fontWeight: '600' }}>
          Criar conta
        </Link>
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: 16 },
  footer: { fontSize: 15, textAlign: 'center', marginTop: 8 },
});
