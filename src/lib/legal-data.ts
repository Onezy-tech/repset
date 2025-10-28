import legalData from '@/data/legal-pages.json';

export type LegalPageType = 'terms' | 'privacypolicy' | 'refundpolicy';

export interface LegalPageData {
    title: string;
    subtitle: string;
    icon: string;
    lastUpdated: string;
    contactEmail: string;
    contactLabel: string;
    sections: Array<{
        id: string;
        title: string;
        icon: string;
        content: any;
    }>;
    navigation: {
        prev: { href: string; title: string };
        next: { href: string; title: string };
    };
}

/**
 * Get legal page data by type
 */
export function getLegalPageData(pageType: LegalPageType): LegalPageData {
    return legalData[pageType] as LegalPageData;
}

/**
 * Get all available legal page types
 */
export function getLegalPageTypes(): LegalPageType[] {
    return Object.keys(legalData) as LegalPageType[];
}

/**
 * Update legal page data (for admin use)
 */
export function updateLegalPageData(pageType: LegalPageType, data: Partial<LegalPageData>) {
    // This would typically connect to a database or CMS
    // For now, it's a placeholder for future implementation
    console.log(`Updating ${pageType} with:`, data);
}

/**
 * Get navigation links for legal pages
 */
export function getLegalNavigation() {
    return [
        { href: '/terms', title: 'Terms & Conditions', type: 'terms' as LegalPageType },
        { href: '/privacypolicy', title: 'Privacy Policy', type: 'privacypolicy' as LegalPageType },
        { href: '/refundpolicy', title: 'Refund Policy', type: 'refundpolicy' as LegalPageType },
    ];
}