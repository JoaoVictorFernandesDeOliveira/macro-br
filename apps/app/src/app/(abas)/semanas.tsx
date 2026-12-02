import { ComingSoon } from '@/components/coming-soon';
import { Screen } from '@/components/screen';

export default function WeeksScreen() {
  return (
    <Screen title="Semanas">
      <ComingSoon
        what="Saldo da semana, meta × resultado, proteína batida e variação do peso."
        pr="etapa das Semanas"
      />
    </Screen>
  );
}
