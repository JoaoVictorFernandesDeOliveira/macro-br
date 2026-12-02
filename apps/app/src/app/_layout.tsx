import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, useColorScheme, View } from 'react-native';
import { AuthProvider, useAuth } from '@/features/auth/auth-context';
import { colors } from '@/theme/colors';

/** Raiz do app: tema claro/escuro, sessão e quais telas cada um pode abrir. */
export default function RootLayout() {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const palette = colors[scheme];
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;

  return (
    <ThemeProvider
      value={{
        ...base,
        colors: {
          ...base.colors,
          primary: palette.primary,
          background: palette.background,
          card: palette.surface,
          text: palette.text,
          border: palette.border,
        },
      }}
    >
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </ThemeProvider>
  );
}

function RootNavigator() {
  const { state } = useAuth();
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';

  if (state.status === 'loading') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors[scheme].primary} />
      </View>
    );
  }

  const signedIn = state.status === 'signedIn';
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* Logado: as abas. Sem login, quem tentar abrir uma aba vai para "Entrar". */}
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(abas)" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="entrar" />
        <Stack.Screen name="cadastro" />
      </Stack.Protected>
      {/* Termos e Política abrem para todo mundo, logado ou não. */}
      <Stack.Screen name="termos" options={{ headerShown: true, title: 'Termos de Uso' }} />
      <Stack.Screen
        name="privacidade"
        options={{ headerShown: true, title: 'Política de Privacidade' }}
      />
    </Stack>
  );
}
