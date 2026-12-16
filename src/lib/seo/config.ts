/**
 * SEO Configuration
 * Central configuration for all SEO-related settings
 */

export const SEO_CONFIG = {
    // Site Information
    siteName: 'Repset',
    siteUrl: process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, '') || 'https://repset.in',
    defaultTitle: 'Repset - Modern Gym Management Platform',
    titleTemplate: '%s | Repset',
    defaultDescription: 'Transform your gym with Repset - the all-in-one gym management platform. Manage memberships, track workouts, process payments, and grow your fitness business.',

    // Contact & Social
    email: 'support@repset.com',
    phone: '+1-XXX-XXX-XXXX', // Update with actual phone

    // Social Media
    social: {
        twitter: '@repset', // Update with actual handle
        facebook: 'https://facebook.com/repset', // Update with actual URL
        instagram: 'https://instagram.com/repset', // Update with actual URL
        linkedin: 'https://linkedin.com/company/repset', // Update with actual URL
    },

    // Default Images
    images: {
        ogImage: '/images/og-default.jpeg',
        twitterImage: '/images/twitter-default.jpeg',
        logo: '/images/logo.png',
    },

    // Organization Info
    organization: {
        name: 'Repset',
        legalName: 'Repset Inc.',
        foundingDate: '2024',
        description: 'Modern gym management platform for fitness businesses',
        logo: '/images/logo.png',
    },

    // Default Keywords
    defaultKeywords: [
        'gym management software',
        'fitness center management',
        'gym membership management',
        'workout tracking',
        'gym payment processing',
        'fitness business software',
        'gym CRM',
        'member management system',
    ] as string[],
};

export type SEOConfig = typeof SEO_CONFIG;
