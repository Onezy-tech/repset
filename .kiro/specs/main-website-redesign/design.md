# Design Document

## Overview

The main website redesign will transform the current multi-page structure into a comprehensive single-page application that showcases all platform capabilities. The design consolidates existing components (Hero, Features, Benefits, Pricing, CTA, Footer) while enhancing the Features section with role-based functionality descriptions and simplifying the Footer with proper navigation links and contact integration.

## Architecture

### Component Structure
```
MainPage
├── ScrollProgress (existing)
├── FloatingElements (existing)
├── Hero (existing)
├── Features (core platform features)
├── Benefits (enhanced with role-based features)
├── Pricing (integrated from PricingPage)
├── CTA (existing)
└── Footer (simplified with proper links)
```

### Page Flow
1. **Hero Section** - Landing introduction with primary CTA
2. **Features Section** - Core platform capabilities (Member Management, Analytics, Mobile App, etc.)
3. **Benefits Section** - Role-based feature showcase (superadmin, admin, staff, member specific features)
4. **Pricing Section** - Complete pricing component integration
5. **CTA Section** - Final conversion opportunity
6. **Footer Section** - Simplified navigation and contact

## Components and Interfaces

### Enhanced Features Component

The Features component will be redesigned to showcase role-based functionality:

#### Role-Based Feature Categories
- **Superadmin Features**: Platform-wide management and analytics
- **Admin Features**: Gym management and operations
- **Staff Features**: Daily operations and personal management
- **Member Features**: Personal fitness and gym interaction

#### Feature Display Structure
```typescript
interface RoleFeature {
  role: 'superadmin' | 'admin' | 'staff' | 'member';
  category: string;
  title: string;
  description: string;
  icon: string;
  isComingSoon: boolean;
  items: string[];
}
```

#### Visual Design
- Tabbed interface or accordion for role switching
- Card-based layout for feature categories
- Clear indicators for "Coming Soon" features
- Consistent iconography and color coding per role

### Integrated Pricing Component

The existing PricingPage component will be integrated as a section:

#### Integration Approach
- Use existing `src/components/main/home/Pricing.tsx` as base
- Maintain all current functionality (billing toggle, feature comparison)
- Ensure consistent styling with overall page design
- Preserve responsive behavior and animations

#### Component Structure
```typescript
// Reuse existing Pricing component
import Pricing from './Pricing';

// Integration in MainPage
<Pricing />
```

### Simplified Footer Component

The Footer will be streamlined with proper navigation:

#### Navigation Structure
- **Product**: Features, Pricing, Documentation
- **Company**: About, Contact, Careers
- **Support**: Help Center, Community
- **Legal**: Privacy, Terms, Security

#### Contact Integration
- Replace complex contact forms with simple "Contact Us" button
- Email integration: `mailto:repset.onezy@gmail.com`
- Clear call-to-action placement

#### Footer Links Mapping
```typescript
interface FooterSection {
  title: string;
  links: {
    name: string;
    href: string;
    isExternal?: boolean;
  }[];
}
```

## Data Models

### Role-Based Features Data Structure

```typescript
interface FeatureGroup {
  label: string;
  items: FeatureItem[];
}

interface FeatureItem {
  href: string;
  label: string;
  icon: string;
  isComing: boolean;
  badge?: string;
  description?: string;
}

interface RoleFeatures {
  role: 'superadmin' | 'admin' | 'staff' | 'member';
  groups: FeatureGroup[];
}
```

### Simplified Feature Descriptions

Based on the provided navigation structure, features will be organized as:

#### Superadmin Features
- **Core**: Dashboard, Platform Analytics
- **Management**: User Management, Plan Management, Subscription Management, Gym Management, Admin Management, Data Migrations
- **Support**: Support Center
- **System**: System Settings, Platform Logs, Security Center, Feature Flags, Feature Management, System Health

#### Admin Features
- **General**: Dashboard
- **Management**: Gyms, Members, Staff, Plans
- **Class & Sessions**: Class Management, Class Schedule, Instructors, Class Attendance
- **Insights & Reporting**: Engagement Reports, Financial Reports, Member Retention, Multi-Gym Insights, Custom Dashboards
- **Health & Fitness**: Instructors, Routines & Exercises, Diet & Nutrition
- **Subscription**: Subscription Management
- **Migration**: Migrate Data, Migration Requests
- **Support**: Support, AI Assistant

#### Staff Features
- **Daily Operations**: Attendance
- **Salary**: Salary Management
- **Profile**: Profile, Personal Training Plans
- **Tools & Scheduling**: Shift Scheduler, Operational Checklists
- **Support**: Support Center

#### Member Features
- **My Fitness**: Dashboard, Goals & Progress, Social Feed, AI Coach
- **Gym Activities**: Measurements, Class Booking, Leaderboards
- **Account**: Membership, Profile, Rewards & Challenges, Mobile App Links

## Error Handling

### Component Error Boundaries
- Wrap each major section in error boundaries
- Graceful degradation for failed components
- Fallback UI for missing data or failed API calls

### Loading States
- Progressive loading for heavy components
- Skeleton screens for content areas
- Smooth transitions between loading and loaded states

### Responsive Behavior
- Mobile-first design approach
- Breakpoint-specific layouts
- Touch-friendly interactions on mobile devices

## Testing Strategy

### Component Testing
- Unit tests for individual components
- Integration tests for component interactions
- Visual regression tests for design consistency

### User Experience Testing
- Cross-browser compatibility testing
- Mobile responsiveness testing
- Performance testing for page load times
- Accessibility testing for WCAG compliance

### Content Testing
- Verify all role-based features are accurately represented
- Test all navigation links and contact functionality
- Validate pricing component integration

## Implementation Considerations

### Performance Optimization
- Lazy loading for non-critical components
- Image optimization for feature illustrations
- Code splitting for better initial load times

### SEO Optimization
- Proper heading hierarchy (H1, H2, H3)
- Meta descriptions and structured data
- Internal linking structure

### Accessibility
- ARIA labels for interactive elements
- Keyboard navigation support
- Screen reader compatibility
- Color contrast compliance

### Browser Support
- Modern browser compatibility (Chrome, Firefox, Safari, Edge)
- Progressive enhancement for older browsers
- Polyfills for required features

## Visual Design System

### Color Palette
- Primary: Red gradient (#ef4444 to #dc2626)
- Background: Dark gradient (gray-950 to gray-900)
- Text: White primary, gray-400 secondary
- Accents: Red-500/20 for highlights

### Typography
- Headings: Bold, large scale (3xl to 6xl)
- Body: Base to lg sizes
- Consistent line heights and spacing

### Animation and Interactions
- Framer Motion for smooth animations
- Hover effects and micro-interactions
- Scroll-triggered animations
- Consistent transition durations (0.3s standard)

### Layout System
- Max-width container (7xl)
- Consistent padding (px-4 sm:px-6 lg:px-8)
- Grid-based layouts for features and pricing
- Responsive spacing system