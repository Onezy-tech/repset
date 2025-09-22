# Subscription Components

This directory contains components related to subscription management and billing functionality.

## ThemedSubscriptionWrapper

A wrapper component that provides consistent theming and layout structure for subscription pages, matching the admin page styling.

### Features

- **Consistent Theming**: Matches admin page color scheme, typography, and component styling
- **Breadcrumb Navigation**: Provides contextual navigation with proper accessibility
- **Responsive Design**: Works on both mobile and desktop viewports
- **Header Actions**: Support for action buttons in the header area
- **Animation**: Smooth entrance animations using Framer Motion

### Usage

```tsx
import ThemedSubscriptionWrapper from '@/components/subscription/ThemedSubscriptionWrapper';

const breadcrumbs = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Subscription", href: "/subscription" },
  { label: "Current Page", current: true },
];

const headerActions = (
  <Button>
    <CreditCard className="h-4 w-4 mr-2" />
    Upgrade Plan
  </Button>
);

<ThemedSubscriptionWrapper
  title="Subscription Management"
  description="Manage your platform subscription and billing"
  breadcrumbs={breadcrumbs}
  headerActions={headerActions}
>
  {/* Your subscription page content */}
</ThemedSubscriptionWrapper>
```

### Props

- `children` (ReactNode): The content to be wrapped
- `title` (string): The page title displayed in the header
- `description` (string, optional): Description text below the title
- `breadcrumbs` (BreadcrumbItem[], optional): Array of breadcrumb items for navigation
- `className` (string, optional): Additional CSS classes
- `headerActions` (ReactNode, optional): Action buttons or elements for the header

### BreadcrumbItem Interface

```tsx
interface BreadcrumbItem {
  label: string;        // Display text for the breadcrumb
  href?: string;        // Link URL (optional)
  current?: boolean;    // Whether this is the current page
}
```

## SubscriptionBreadcrumb

A standalone breadcrumb navigation component used by ThemedSubscriptionWrapper.

### Features

- **Accessibility**: Proper ARIA labels and semantic markup
- **Keyboard Navigation**: Full keyboard support with focus indicators
- **Home Link**: Always includes a home icon link
- **Current Page Indication**: Visual and semantic indication of current page

### Usage

```tsx
import SubscriptionBreadcrumb from '@/components/ui/SubscriptionBreadcrumb';

const items = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Subscription", href: "/subscription" },
  { label: "Current Page", current: true },
];

<SubscriptionBreadcrumb items={items} />
```

## Design Principles

### Consistency with Admin Pages

The components follow the same design patterns as admin pages:

- **Dark Theme**: Uses the same dark color scheme with gray-900/800 backgrounds
- **Typography**: Matches admin page font weights and sizes
- **Spacing**: Uses consistent spacing patterns (space-y-6, space-y-8)
- **Cards**: Uses the same card component styling with gradients and borders
- **Animations**: Consistent motion design with Framer Motion

### Responsive Design

- **Mobile First**: Designed to work well on mobile devices
- **Breakpoints**: Uses Tailwind's responsive prefixes (sm:, md:, lg:)
- **Flexible Layout**: Header actions stack on mobile, side-by-side on desktop
- **Touch Friendly**: Proper touch targets and spacing

### Accessibility

- **WCAG 2.1 AA Compliance**: Meets accessibility standards
- **Keyboard Navigation**: Full keyboard support
- **Screen Readers**: Proper ARIA labels and semantic markup
- **Focus Management**: Visible focus indicators
- **Color Contrast**: Sufficient contrast ratios

## Testing

The components include comprehensive tests covering:

- **Props Validation**: Ensures all props are handled correctly
- **Breadcrumb Logic**: Tests breadcrumb item structure and behavior
- **Accessibility**: Validates ARIA attributes and semantic markup
- **Responsive Behavior**: Tests layout at different screen sizes

Run tests with:

```bash
npm test -- src/components/subscription/__tests__/
npm test -- src/components/ui/__tests__/SubscriptionBreadcrumb.test.tsx
```

## Examples

See `examples/ThemedSubscriptionWrapperExample.tsx` for a complete usage example with cards, buttons, and typical subscription page content.