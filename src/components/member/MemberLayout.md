# MemberLayout Component System

## Overview

The MemberLayout component system provides a responsive layout framework for the member dashboard. It integrates with existing AutoSidebar and AutoHeader components through the parent layout system and provides consistent responsive behavior across all device sizes.

## Components

### MemberLayout
Main responsive wrapper component that provides:
- Mobile-first responsive padding and spacing
- CSS Grid-based responsive layout system
- Two-column layout on desktop (8/4 split)
- Single column on mobile and tablet
- Maximum width constraint for large screens

### MemberSection
Wrapper for dashboard sections that provides:
- Consistent card styling with responsive padding
- Optional section headers with title and description
- Responsive text sizing
- Smooth transitions

### MemberGrid
Responsive grid wrapper for card-based layouts:
- Configurable columns for mobile, tablet, and desktop
- Consistent gap spacing that scales with screen size
- Flexible grid system for different content types

### MemberCard
Individual card component for dashboard items:
- Consistent styling and responsive padding
- Optional hover effects
- Smooth transitions
- Flexible content container

## Usage

```tsx
import { MemberLayout, MemberSection, MemberGrid, MemberCard } from '@/components/member';

export function DashboardPage() {
  return (
    <MemberLayout>
      <MemberSection title="Dashboard Overview">
        <MemberGrid columns={{ mobile: 1, tablet: 2, desktop: 3 }}>
          <MemberCard>
            <h3>Subscription Status</h3>
            <p>Active membership</p>
          </MemberCard>
          <MemberCard>
            <h3>Today's Activities</h3>
            <p>2 classes scheduled</p>
          </MemberCard>
        </MemberGrid>
      </MemberSection>
    </MemberLayout>
  );
}
```

## Responsive Breakpoints

- **Mobile**: `< 768px` - Single column, larger touch targets
- **Tablet**: `768px - 1024px` - Adaptive layouts, condensed spacing
- **Desktop**: `> 1024px` - Multi-column layouts, full features
- **Large Desktop**: `> 1440px` - Enhanced spacing and larger content areas

## Integration

The MemberLayout system integrates with:
- **GymAccessGuard**: Security and access control
- **AutoSidebar**: Responsive sidebar navigation
- **AutoHeader**: Responsive header component
- **MemberLayoutWrapper**: Profile completion and routing logic

## Design Principles

1. **Mobile-First**: All responsive design starts with mobile and scales up
2. **Progressive Enhancement**: Features and layout complexity increase with screen size
3. **Consistent Spacing**: Uses a systematic approach to padding and margins
4. **Flexible Grid**: Adapts to different content types and requirements
5. **Smooth Transitions**: All responsive changes are animated for better UX