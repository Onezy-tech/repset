import LegalPageLayout from '@/components/legal/LegalPageLayout';
import legalData from '@/data/legal-pages.json';

export default function PrivacyPolicyPage() {
    return <LegalPageLayout data={legalData.privacypolicy} />;
}

export const metadata = {
    title: 'Privacy Policy | RepSet',
    description: 'Learn how RepSet protects your privacy and handles your personal information.',
};
