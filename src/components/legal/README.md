# Legal Pages System

This modular legal pages system allows you to manage Terms & Conditions, Privacy Policy, and Refund Policy pages through a single reusable component and JSON data structure.

## Structure

```
src/
├── components/legal/
│   ├── LegalPageLayout.tsx    # Reusable layout component
│   └── README.md             # This file
├── data/
│   └── legal-pages.json     # All legal page content
├── lib/
│   └── legal-data.ts        # Utility functions
└── app/(main)/
    ├── terms/page.tsx
    ├── privacypolicy/page.tsx
    └── refundpolicy/page.tsx
```

## Usage

### Adding a New Legal Page

1. Add the page data to `src/data/legal-pages.json`:

```json
{
  "newpage": {
    "title": "New Legal Page",
    "subtitle": "Description of the page",
    "icon": "ri-file-text-line",
    "lastUpdated": "December 2024",
    "contactEmail": "legal@repset.com",
    "contactLabel": "Contact Legal",
    "sections": [
      {
        "id": "section1",
        "title": "Section Title",
        "icon": "ri-information-line",
        "content": {
          "intro": "Introduction text...",
          "items": ["Item 1", "Item 2"]
        }
      }
    ],
    "navigation": {
      "prev": { "href": "/terms", "title": "Terms" },
      "next": { "href": "/privacy", "title": "Privacy" }
    }
  }
}
```

2. Create the page component:

```tsx
// src/app/(main)/newpage/page.tsx
import LegalPageLayout from '@/components/legal/LegalPageLayout';
import legalData from '@/data/legal-pages.json';

export default function NewPagePage() {
  return <LegalPageLayout data={legalData.newpage} />;
}

export const metadata = {
  title: 'New Legal Page | RepSet',
  description: 'Description of the new legal page.',
};
```

### Modifying Content

Simply edit the JSON file at `src/data/legal-pages.json`. The changes will be reflected immediately.

### Content Types Supported

The system supports various content types:

- **Basic text**: `intro`, `description`
- **Lists**: `items`, `requirements`, `notifications`
- **Categories**: `categories` (with icons and items)
- **Steps**: `steps` (numbered process steps)
- **Grids**: `measures`, `rights`, `phases`
- **Alert boxes**: `notice`, `principles`, `enforcement`
- **Contact info**: `contact` (with email, phone, hours)
- **Links**: `links` (with href, title, icon)

### Styling

The component uses Tailwind CSS with a dark theme and red accent colors. All styling is contained within the component.

### Icons

Uses Remix Icons (ri-*). Make sure the icon classes are available in your project.

## Example Content Structures

### Simple List Section
```json
{
  "id": "overview",
  "title": "Overview",
  "icon": "ri-information-line",
  "content": {
    "intro": "This is an introduction paragraph.",
    "items": ["Item 1", "Item 2", "Item 3"]
  }
}
```

### Process Steps
```json
{
  "id": "process",
  "title": "Process",
  "icon": "ri-flow-chart",
  "content": {
    "steps": [
      {
        "step": 1,
        "title": "First Step",
        "description": "Description of the first step"
      }
    ]
  }
}
```

### Categories with Icons
```json
{
  "id": "services",
  "title": "Services",
  "icon": "ri-service-line",
  "content": {
    "categories": [
      {
        "title": "Category Name",
        "icon": "ri-dashboard-line",
        "items": ["Feature 1", "Feature 2"]
      }
    ]
  }
}
```

## Customization

To customize the appearance:

1. Modify the Tailwind classes in `LegalPageLayout.tsx`
2. Change the color scheme by replacing `red-` classes
3. Adjust the layout by modifying the grid structures
4. Add new content types by extending the `ContentRenderer` component

## Future Enhancements

- Database integration for dynamic content management
- Admin interface for content editing
- Multi-language support
- Version history and change tracking
- SEO optimization features