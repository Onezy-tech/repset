# SEO Implementation Guide

This directory contains all SEO-related utilities and configurations for the Repset platform.

## 📁 Structure

```
src/lib/seo/
├── config.ts              # Central SEO configuration
├── metadata.ts            # Metadata generation utilities
├── structured-data.ts     # Schema.org JSON-LD generators
├── index.ts              # Main exports
└── README.md             # This file
```

## 🚀 Quick Start

### Basic Page Metadata

```typescript
import { generateMetadata } from '@/lib/seo';
import { Metadata } from 'next';

export const metadata: Metadata = generateMetadata({
  title: 'Your Page Title',
  description: 'Your page description',
  keywords: ['keyword1', 'keyword2'],
  url: '/your-page',
  canonical: '/your-page',
});
```

### Protected Pages (No Index)

```typescript
import { generateProtectedMetadata } from '@/lib/seo';

export const metadata = generateProtectedMetadata(
  'Dashboard',
  'Protected area - Login required'
);
```

### Article/Blog Pages

```typescript
import { generateArticleMetadata } from '@/lib/seo';

export const metadata = generateArticleMetadata({
  title: 'Article Title',
  description: 'Article description',
  author: 'Author Name',
  publishedTime: '2024-01-15T10:00:00Z',
  modifiedTime: '2024-01-16T10:00:00Z',
  tags: ['tag1', 'tag2'],
  url: '/blog/article-slug',
});
```

## 📊 Structured Data

### Organization Schema

```typescript
import { generateOrganizationSchema } from '@/lib/seo';

const schema = generateOrganizationSchema();

// In your component:
<Script
  id="organization-schema"
  type="application/ld+json"
  dangerouslySetInnerHTML={schema}
  strategy="beforeInteractive"
/>
```

### Breadcrumb Schema

```typescript
import { generateBreadcrumbSchema } from '@/lib/seo';

const breadcrumbs = [
  { name: 'Home', url: '/' },
  { name: 'Features', url: '/features' },
  { name: 'Membership', url: '/features/membership' },
];

const schema = generateBreadcrumbSchema(breadcrumbs);
```

### FAQ Schema

```typescript
import { generateFAQSchema } from '@/lib/seo';

const faqs = [
  {
    question: 'What is Repset?',
    answer: 'Repset is a modern gym management platform...',
  },
  // More FAQs...
];

const schema = generateFAQSchema(faqs);
```

### Product Schema (for Pricing)

```typescript
import { generateProductSchema } from '@/lib/seo';

const schema = generateProductSchema({
  name: 'Pro Plan',
  description: 'Professional gym management features',
  price: '99.00',
  currency: 'USD',
  features: ['Feature 1', 'Feature 2'],
});
```

## 🎯 Best Practices

### Title Tags
- Keep under 60 characters (50-55 ideal)
- Include primary keyword at the beginning
- Add brand name at the end
- Make unique for every page
- Use natural language

### Meta Descriptions
- Keep 150-160 characters (155 ideal)
- Include call-to-action
- Use target keywords naturally
- Accurately describe page content
- Make compelling and unique

### Keywords
- Use 5-10 relevant keywords
- Mix broad and specific terms
- Include variations and synonyms
- Focus on user intent
- Don't keyword stuff

### Canonical URLs
- Always use absolute URLs
- Set for every page
- Use for duplicate content prevention
- Consistent with URL structure

### Structured Data
- Add Organization schema to root layout
- Add Website schema to homepage
- Add Breadcrumb schema to all pages
- Add FAQ schema where applicable
- Add Product schema for pricing
- Test with Google Rich Results Test

## 🔧 Configuration

Update `src/lib/seo/config.ts` with your site information:

```typescript
export const SEO_CONFIG = {
  siteName: 'Your Site Name',
  siteUrl: 'https://yoursite.com',
  defaultTitle: 'Your Default Title',
  // ... more config
};
```

## 📝 Sitemap & Robots.txt

### Sitemap
Located at `/sitemap.xml` (src/app/sitemap.xml/route.ts)
- Automatically generated
- Includes all public pages
- Updates on every request
- Cached for 1 hour

### Robots.txt
Located at `/robots.txt` (src/app/robots.txt/route.ts)
- Allows all crawlers
- Blocks admin/private routes
- References sitemap
- Cached for 24 hours

## 🧪 Testing

### Local Testing
1. View page source (Ctrl+U)
2. Check meta tags in `<head>`
3. Verify structured data scripts
4. Test canonical URLs

### Online Tools
- [Google Rich Results Test](https://search.google.com/test/rich-results)
- [Google Search Console](https://search.google.com/search-console)
- [Schema.org Validator](https://validator.schema.org/)
- [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/)
- [Twitter Card Validator](https://cards-dev.twitter.com/validator)

## 📈 Monitoring

### Google Search Console
1. Add property
2. Verify ownership
3. Submit sitemap
4. Monitor coverage
5. Check performance
6. Fix issues

### Key Metrics
- Organic traffic
- Click-through rate (CTR)
- Average position
- Impressions
- Core Web Vitals
- Mobile usability

## 🚨 Common Issues

### Pages Not Indexed
- Check robots.txt
- Verify sitemap
- Check noindex tags
- Submit to Search Console

### Duplicate Content
- Set canonical URLs
- Use 301 redirects
- Consolidate similar pages

### Low Rankings
- Improve content quality
- Optimize keywords
- Build backlinks
- Improve page speed

## 📚 Resources

- [Google SEO Starter Guide](https://developers.google.com/search/docs/beginner/seo-starter-guide)
- [Schema.org Documentation](https://schema.org/)
- [Next.js Metadata API](https://nextjs.org/docs/app/building-your-application/optimizing/metadata)
- [Web.dev SEO](https://web.dev/learn/seo/)

## 🔄 Updates

When adding new pages:
1. Add metadata using `generateMetadata()`
2. Update sitemap if needed
3. Add structured data if applicable
4. Test with SEO tools
5. Submit to Search Console

## 💡 Tips

- Use descriptive URLs
- Optimize images with alt text
- Improve page speed
- Make mobile-friendly
- Use HTTPS everywhere
- Build quality backlinks
- Create valuable content
- Monitor Core Web Vitals
