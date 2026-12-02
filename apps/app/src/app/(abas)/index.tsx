import { ApiStatus } from '@/components/api-status';
import { ComingSoon } from '@/components/coming-soon';
import { Screen } from '@/components/screen';
import { formatToday } from '@/lib/dates';

export default function TodayScreen() {
  return (
    <Screen title="Hoje" subtitle={formatToday()}>
      <ApiStatus />
      <ComingSoon
        what="Calorias e proteína do dia, saldo em mín–média–máx, água e refeições."
        pr="etapa da tela Hoje"
      />
    </Screen>
  );
}
