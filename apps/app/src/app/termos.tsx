import { LegalDocumentView } from '@/components/legal-document';
import { terms } from '@/legal/terms';

export default function TermsScreen() {
  return <LegalDocumentView document={terms} />;
}
