import { ComingSoon } from '@/components/coming-soon';
import { Screen } from '@/components/screen';

export default function ProfileScreen() {
  return (
    <Screen title="Perfil">
      <ComingSoon
        what="Cadastro e login, avaliação, metas com as fontes, exportar dados e excluir a conta."
        pr="etapa de cadastro e login"
      />
    </Screen>
  );
}
