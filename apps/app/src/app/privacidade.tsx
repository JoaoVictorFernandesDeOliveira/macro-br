import { LegalDocumentView } from '@/components/legal-document';
import { privacy } from '@/legal/privacy';

export default function PrivacyScreen() {
  return <LegalDocumentView document={privacy} />;
}
