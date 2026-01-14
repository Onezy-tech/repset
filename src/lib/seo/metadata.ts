/**
 * Metadata Generation Utilities
 * Helper functions to generate Next.js metadata objects
 */

import { Metadata } from 'next';
import { SEO_CONFIG } from './config';

export interface PageMetadataProps {
    title?: string;
    description?: string;
    keywords?: string[];
    image?: string;
    url?: string;
    type?: 'website' | 'article' | 'profile';
    publishedTime?: string;
    modifiedTime?: string;
    author?: string;
    noIndex?: boolean;
    canonical?: string;
}

/**
 * Generate metadata for a page
 */
export function generateMetadata(props: PageMetadataProps): Metadata {
    const {
        title,
        description = SEO_CONFIG.defaultDescription,
        keywords = SEO_CONFIG.defaultKeywords,
        image = SEO_CONFIG.images.ogImage,
        url,
        type = 'website',
        publishedTime,
        modifiedTime,
        author,
        noIndex = false,
        canonical,
    } = props;

    const pageTitle = title || SEO_CONFIG.defaultTitle;
    const fullUrl = url ? `${SEO_CONFIG.siteUrl}${url}` : SEO_CONFIG.siteUrl;
    const imageUrl = image.startsWith('http') ? image : `${SEO_CONFIG.siteUrl}${image}`;
    const canonicalUrl = canonical ? `${SEO_CONFIG.siteUrl}${canonical}` : fullUrl;

    const metadata: Metadata = {
        title: pageTitle,
        description,
        keywords,
        authors: author ? [{ name: author }] : [{ name: 'Repset Team' }],
        creator: 'Repset',
        publisher: 'Repset',

        // Robots
        robots: {
            index: !noIndex,
            follow: !noIndex,
            googleBot: {
                index: !noIndex,
                follow: !noIndex,
                'max-video-preview': -1,
                'max-image-preview': 'large',
                'max-snippet': -1,
            },
        },

        // Canonical URL
        alternates: {
            canonical: canonicalUrl,
        },

        // Open Graph
        openGraph: {
            type,
            locale: 'en_US',
            url: fullUrl,
            title: pageTitle,
            description,
            siteName: SEO_CONFIG.siteName,
            images: [
                {
                    url: imageUrl,
                    width: 1200,
                    height: 630,
                    alt: pageTitle,
                },
            ],
            ...(publishedTime && { publishedTime }),
            ...(modifiedTime && { modifiedTime }),
        },

        // Twitter
        twitter: {
            card: 'summary_large_image',
            title: pageTitle,
            description,
            images: [imageUrl],
            creator: SEO_CONFIG.social.twitter,
            site: SEO_CONFIG.social.twitter,
        },
    };

    return metadata;
}

/**
 * Generate metadata for article/blog pages
 */
export function generateArticleMetadata(props: {
    title: string;
    description: string;
    author: string;
    publishedTime: string;
    modifiedTime?: string;
    tags?: string[];
    image?: string;
    url: string;
}): Metadata {
    return generateMetadata({
        ...props,
        type: 'article',
        keywords: props.tags || SEO_CONFIG.defaultKeywords,
    });
}

/**
 * Generate metadata for protected pages (noindex)
 */
export function generateProtectedMetadata(title: string, description?: string): Metadata {
    return generateMetadata({
        title,
        description: description || 'Protected page - Login required',
        noIndex: true,
    });
}
