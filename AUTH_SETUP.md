# Authentication Setup with Clerk

## Overview

This project uses Clerk for authentication with custom-styled sign-in and sign-up pages that match the RepSet fitness theme. The pages feature a dark theme with red accent colors and gym-focused branding.

## Features

### Sign-In Page (`/sign-in`)
- **Location**: `src/app/sign-in/[[...sign-in]]/page.tsx`
- **Features**:
  - Custom RepSet branding with gym-focused messaging
  - Two-column layout (desktop) with features showcase
  - Mobile-responsive design
  - Dark theme with red accents matching the project theme
  - Clerk authentication integration with custom styling

### Sign-Up Page (`/sign-up`)
- **Location**: `src/app/sign-up/[[...sign-up]]/page.tsx`
- **Features**:
  - Welcoming onboarding experience
  - Benefits and community features highlighted
  - Mobile-responsive design
  - Consistent styling with sign-in page
  - Call-to-action messaging for fitness journey

## Styling and Theme

Both pages use the project's design system:
- **Colors**: Dark background (#2C2C2C) with red accents (#B4322C)
- **Fonts**: 
  - Headings: Orbitron (var(--font-heading))
  - Subheadings: Montserrat (var(--font-subheading))
  - Body: Inter (var(--font-body))
- **Components**: shadcn/ui Card components with custom styling
- **Icons**: Lucide React icons (Dumbbell, Users, Trophy, Target)

## Required Environment Variables

Make sure you have the following Clerk environment variables configured:

```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/
```

## Middleware Configuration

The middleware (`src/middleware.ts`) is already configured to:
- Protect API routes
- Allow public access to auth pages
- Handle webhook routes

## Custom Styling

Both auth pages use custom Clerk appearance configurations to match the project theme:

```typescript
appearance={{
  elements: {
    formButtonPrimary: "bg-primary hover:bg-primary/90 text-primary-foreground font-subheading font-medium",
    formFieldInput: "bg-input border-border text-foreground placeholder:text-muted-foreground font-body",
    formFieldLabel: "text-foreground font-subheading font-medium",
    // ... additional styling
  }
}}
```

## Usage

### Redirecting to Auth Pages

The invitation acceptance page already includes proper redirect logic:

```typescript
useEffect(() => {
  if (isLoaded && !isSignedIn) {
    router.push(`/sign-in?redirect_url=${encodeURIComponent(window.location.pathname)}`);
  }
}, [isLoaded, isSignedIn, router]);
```

### Protected Routes

Use the `useAuth` hook from Clerk to protect routes:

```typescript
import { useAuth } from '@clerk/nextjs';

const { isSignedIn, isLoaded } = useAuth();

if (!isLoaded) return <div>Loading...</div>;
if (!isSignedIn) return <div>Please sign in</div>;
```

## Mobile Responsiveness

Both pages are fully responsive:
- **Desktop**: Two-column layout with branding on the left, form on the right
- **Mobile**: Single-column layout with compact logo header
- **Tablet**: Adaptive layout that works well on medium screens

## Customization

To modify the branding or messaging:

1. **Logo and branding**: Update the Dumbbell icon and "RepSet" text
2. **Feature highlights**: Modify the feature cards in the left column
3. **Colors**: Adjust the CSS custom properties in `globals.css`
4. **Messaging**: Update the welcome text and descriptions

## Integration with Database

The auth system integrates with your Prisma database through:
- `src/lib/auth.ts` - Server-side auth utilities
- User creation handled via Clerk webhooks
- Admin profile management for gym owners

## Testing

1. Visit `/sign-in` to test the sign-in page
2. Visit `/sign-up` to test the sign-up page
3. Test the redirect functionality with invitation links
4. Verify mobile responsiveness across different screen sizes

## Troubleshooting

**Common Issues**:
1. **Styling not applied**: Ensure Tailwind classes are properly configured
2. **Redirect loops**: Check middleware configuration and environment variables
3. **Mobile layout issues**: Verify responsive classes and test on actual devices
4. **Font loading**: Ensure custom fonts are properly imported in the layout

**Debug Steps**:
1. Check browser console for errors
2. Verify Clerk environment variables
3. Test with different browsers and devices
4. Check network tab for failed requests
