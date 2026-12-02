import { ComingSoon } from '@/components/coming-soon';
import { Screen } from '@/components/screen';
import { useAuth } from '@/features/auth/auth-context';
import { formatToday } from '@/lib/dates';

export default function TodayScreen() {
  const { state } = useAuth();
  const firstName = state.user?.name.split(' ')[0];
  return (
    <Screen title={firstName ? `Olá, ${firstName}` : 'Hoje'} subtitle={formatToday()}>
      <ComingSoon
        what="Calorias e proteína do dia, saldo em mín–média–máx, água e refeições."
        pr="etapa da tela Hoje"
      />
    </Screen>
  );
}
