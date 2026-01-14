/**
 * Structured Data (Schema.org) Generators
 * Generate JSON-LD structured data for rich snippets
 */

import { SEO_CONFIG } from './config';

export interface StructuredDataProps {
    '@type': string;
    [key: string]: any;
}

/**
 * Base function to create JSON-LD script tag
 */
export function createStructuredData(data: StructuredDataProps) {
    return {
        __html: JSON.stringify({
            '@context': 'https://schema.org',
            ...data,
        }),
    };
}

/**
 * Organization Schema
 */
export function generateOrganizationSchema() {
    return createStructuredData({
        '@type': 'Organization',
        name: SEO_CONFIG.organization.name,
        legalName: SEO_CONFIG.organization.legalName,
        url: SEO_CONFIG.siteUrl,
        logo: `${SEO_CONFIG.siteUrl}${SEO_CONFIG.organization.logo}`,
        foundingDate: SEO_CONFIG.organization.foundingDate,
        description: SEO_CONFIG.organization.description,
        email: SEO_CONFIG.email,
        sameAs: [
            SEO_CONFIG.social.facebook,
            SEO_CONFIG.social.twitter,
            SEO_CONFIG.social.instagram,
            SEO_CONFIG.social.linkedin,
        ],
        contactPoint: {
            '@type': 'ContactPoint',
            email: SEO_CONFIG.email,
            contactType: 'Customer Service',
            availableLanguage: ['English'],
        },
    });
}

/**
 * Website Schema
 */
export function generateWebsiteSchema() {
    return createStructuredData({
        '@type': 'WebSite',
        name: SEO_CONFIG.siteName,
        url: SEO_CONFIG.siteUrl,
        description: SEO_CONFIG.defaultDescription,
        publisher: {
            '@type': 'Organization',
            name: SEO_CONFIG.organization.name,
            logo: {
                '@type': 'ImageObject',
                url: `${SEO_CONFIG.siteUrl}${SEO_CONFIG.organization.logo}`,
            },
        },
        potentialAction: {
            '@type': 'SearchAction',
            target: `${SEO_CONFIG.siteUrl}/search?q={search_term_string}`,
            'query-input': 'required name=search_term_string',
        },
    });
}

/**
 * Breadcrumb Schema
 */
export function generateBreadcrumbSchema(items: Array<{ name: string; url: string }>) {
    return createStructuredData({
        '@type': 'BreadcrumbList',
        itemListElement: items.map((item, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: item.name,
            item: `${SEO_CONFIG.siteUrl}${item.url}`,
        })),
    });
}

/**
 * Article Schema
 */
export function generateArticleSchema(props: {
    title: string;
    description: string;
    author: string;
    publishedTime: string;
    modifiedTime?: string;
    image?: string;
    url: string;
}) {
    return createStructuredData({
        '@type': 'Article',
        headline: props.title,
        description: props.description,
        image: props.image ? `${SEO_CONFIG.siteUrl}${props.image}` : `${SEO_CONFIG.siteUrl}${SEO_CONFIG.images.ogImage}`,
        datePublished: props.publishedTime,
        dateModified: props.modifiedTime || props.publishedTime,
        author: {
            '@type': 'Person',
            name: props.author,
        },
        publisher: {
            '@type': 'Organization',
            name: SEO_CONFIG.organization.name,
            logo: {
                '@type': 'ImageObject',
                url: `${SEO_CONFIG.siteUrl}${SEO_CONFIG.organization.logo}`,
            },
        },
        mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': `${SEO_CONFIG.siteUrl}${props.url}`,
        },
    });
}

/**
 * FAQ Schema
 */
export function generateFAQSchema(faqs: Array<{ question: string; answer: string }>) {
    return createStructuredData({
        '@type': 'FAQPage',
        mainEntity: faqs.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: {
                '@type': 'Answer',
                text: faq.answer,
            },
        })),
    });
}

/**
 * Product Schema (for pricing/plans)
 */
export function generateProductSchema(props: {
    name: string;
    description: string;
    price: string;
    currency: string;
    image?: string;
    features?: string[];
}) {
    return createStructuredData({
        '@type': 'Product',
        name: props.name,
        description: props.description,
        image: props.image ? `${SEO_CONFIG.siteUrl}${props.image}` : undefined,
        offers: {
            '@type': 'Offer',
            price: props.price,
            priceCurrency: props.currency,
            availability: 'https://schema.org/InStock',
            url: SEO_CONFIG.siteUrl,
        },
        ...(props.features && {
            additionalProperty: props.features.map((feature) => ({
                '@type': 'PropertyValue',
                name: 'Feature',
                value: feature,
            })),
        }),
    });
}

/**
 * Software Application Schema
 */
export function generateSoftwareSchema() {
    return createStructuredData({
        '@type': 'SoftwareApplication',
        name: SEO_CONFIG.siteName,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web Browser',
        description: SEO_CONFIG.defaultDescription,
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: '4.8',
            ratingCount: '100',
        },
    });
}

/**
 * Local Business Schema (for gym locations)
 */
export function generateLocalBusinessSchema(props: {
    name: string;
    address: {
        street: string;
        city: string;
        state: string;
        postalCode: string;
        country: string;
    };
    phone?: string;
    email?: string;
    image?: string;
    priceRange?: string;
}) {
    return createStructuredData({
        '@type': 'HealthAndBeautyBusiness',
        '@id': `${SEO_CONFIG.siteUrl}/gym/${props.name.toLowerCase().replace(/\s+/g, '-')}`,
        name: props.name,
        image: props.image,
        telephone: props.phone,
        email: props.email,
        priceRange: props.priceRange || '$$',
        address: {
            '@type': 'PostalAddress',
            streetAddress: props.address.street,
            addressLocality: props.address.city,
            addressRegion: props.address.state,
            postalCode: props.address.postalCode,
            addressCountry: props.address.country,
        },
    });
}
