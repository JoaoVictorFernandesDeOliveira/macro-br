import { ComingSoon } from '@/components/coming-soon';
import { Screen } from '@/components/screen';

export default function DiaryScreen() {
  return (
    <Screen title="Diário">
      <ComingSoon
        what="Registrar refeições com a busca da TACO, água, treinos, peso e medidas."
        pr="etapa do Diário"
      />
    </Screen>
  );
}
