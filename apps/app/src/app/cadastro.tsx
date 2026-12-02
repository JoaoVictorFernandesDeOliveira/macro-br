import { CURRENT_TERMS_VERSION, signupSchema } from '@macro-br/contracts';
import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/button';
import { Checkbox } from '@/components/checkbox';
import { FormError } from '@/components/form-error';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { useAuth } from '@/features/auth/auth-context';
import { errorMessage } from '@/lib/errors';
import { fieldErrors } from '@/lib/validation';
import { usePalette } from '@/theme/use-palette';

export default function SignUpScreen() {
  const palette = usePalette();
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  /* As duas caixas começam desmarcadas: o aceite precisa ser um ato da pessoa (LGPD). */
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedHealthData, setAcceptedHealthData] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit() {
    setFormError(null);
    const { data, errors: invalid } = fieldErrors(signupSchema, {
      name,
      email: email.trim(),
      password,
      consent: { termsVersion: CURRENT_TERMS_VERSION, acceptedTerms, acceptedHealthData },
    });
    setErrors(invalid ?? {});
    if (!data) return;

    setLoading(true);
    try {
      await signUp(data);
    } catch (error) {
      setFormError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  const link = { color: palette.primary, fontWeight: '600' } as const;

  return (
    <Screen title="Criar conta" subtitle="MacroBR">
      <View style={styles.form}>
        <TextField
          label="Nome"
          hint="Opcional. É como o app vai te chamar."
          value={name}
          onChangeText={setName}
          error={errors.name}
          autoComplete="name"
        />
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
          hint="Pelo menos 8 caracteres."
          value={password}
          onChangeText={setPassword}
          error={errors.password}
          secureTextEntry
          autoComplete="new-password"
        />

        <Checkbox
          checked={acceptedTerms}
          onChange={setAcceptedTerms}
          error={errors['consent.acceptedTerms']}
        >
          Li e aceito os{' '}
          <Link href="/termos" style={link}>
            Termos de Uso
          </Link>{' '}
          e a{' '}
          <Link href="/privacidade" style={link}>
            Política de Privacidade
          </Link>
          .
        </Checkbox>
        <Checkbox
          checked={acceptedHealthData}
          onChange={setAcceptedHealthData}
          error={errors['consent.acceptedHealthData']}
        >
          Autorizo o MacroBR a guardar meus dados de saúde (peso, altura, % de gordura, medidas e
          condições de saúde) para calcular minhas metas e mostrar meu progresso. Esses dados não
          são vendidos nem compartilhados. Posso exportar ou apagar tudo a qualquer momento.
        </Checkbox>
        <Text style={[styles.note, { color: palette.textMuted }]}>
          Sem a autorização dos dados de saúde, o app não consegue calcular suas metas.
        </Text>

        <FormError message={formError} />
        <Button title="Criar conta" onPress={submit} loading={loading} />
      </View>
      <Text style={[styles.footer, { color: palette.textMuted }]}>
        Já tem conta?{' '}
        <Link href="/entrar" style={link}>
          Entrar
        </Link>
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: 16 },
  note: { fontSize: 13 },
  footer: { fontSize: 15, textAlign: 'center', marginTop: 8 },
});
