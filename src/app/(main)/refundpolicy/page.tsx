import LegalPageLayout from '@/components/legal/LegalPageLayout';
import legalData from '@/data/legal-pages.json';

export default function RefundPolicyPage() {
    return <LegalPageLayout data={legalData.refundpolicy} />;
}

export const metadata = {
    title: 'Refund Policy | RepSet',
    description: 'Fair and transparent refund terms for RepSet gym management services.',
};
