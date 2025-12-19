import LegalPageLayout from '@/components/legal/LegalPageLayout';
import legalData from '@/data/legal-pages.json';

export default function TermsPage() {
    return <LegalPageLayout data={legalData.terms} />;
}

export const metadata = {
    title: 'Terms & Conditions | RepSet',
    description: 'Legal terms governing RepSet usage and gym management platform services.',
};
