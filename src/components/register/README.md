# Streamlined Gym Registration

This directory contains the streamlined gym registration form component that implements the requirements from the streamlined gym registration specification.

## Components

### StreamlinedGymRegistrationForm.tsx

The main component that provides a single-page registration form with only essential fields:

- **Gym Name**: Required field for the gym's name
- **Address Fields**: Street, city, state, postal code, and country
- **Contact Information**: Phone number and email address
- **Location Coordinates**: Interactive map picker for precise location

#### Key Features

1. **Single-Page Form**: Simplified from the original 7-step wizard to a single page
2. **Real-time Validation**: Validates fields as users type with immediate feedback
3. **Form State Preservation**: Automatically saves form data to session storage
4. **Authentication Flow Integration**: Preserves form data during sign-in process
5. **Map Integration**: Uses MapPickerHybrid for location selection
6. **Auto-location**: "Use current location" button to auto-fill address and coordinates
7. **Responsive Design**: Works on desktop and mobile devices
8. **Error Handling**: Comprehensive error handling with user-friendly messages

#### Usage

```tsx
import { StreamlinedGymRegistrationForm } from '@/components/register/StreamlinedGymRegistrationForm';

export default function QuickRegisterPage() {
  return <StreamlinedGymRegistrationForm />;
}
```

#### Form Data Structure

The component uses the `MinimalGymData` interface from the form state manager:

```typescript
interface MinimalGymData {
  name: string;
  address: {
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  phone: string;
  email: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
}
```

#### API Integration

The form submits to the `api.gym.create.createMinimal` tRPC endpoint, which:

1. Validates the minimal required data
2. Creates a gym with `PENDING_APPROVAL` status
3. Assigns the user as gym admin
4. Redirects to the gym dashboard

#### Form State Management

- **Auto-save**: Form data is automatically saved to session storage as users type (debounced)
- **Restoration**: Preserved data is restored when the component mounts
- **Authentication Flow**: Data is preserved when users need to sign in mid-flow
- **Cleanup**: Data is cleared after successful submission

#### Validation

Real-time validation includes:

- Required field validation
- Email format validation
- Phone number format validation
- Coordinate validation (latitude/longitude ranges)
- Gym name length limits

#### Error Handling

- Network errors with retry suggestions
- Authentication errors with redirect to sign-in
- Validation errors with field-specific messages
- Geolocation errors with fallback options

## Routes

### /gym/register-quick

The new streamlined registration route that uses the `StreamlinedGymRegistrationForm` component.

## Testing

The component includes comprehensive tests covering:

- Form rendering and field presence
- User input handling
- Form validation
- Data preservation and restoration
- Location selection
- Phone number formatting
- Auto-save functionality

## Dependencies

- **tRPC**: For API communication
- **Framer Motion**: For animations
- **Sonner**: For toast notifications
- **MapPickerHybrid**: For location selection
- **RegisterGymLayout**: For consistent layout
- **Form State Manager**: For data persistence

## Performance Considerations

- **Debounced Auto-save**: Prevents excessive session storage writes
- **Lazy Loading**: Map components are loaded on demand
- **Optimized Bundle**: Minimal dependencies for faster loading
- **Progressive Enhancement**: Works without JavaScript for basic functionality

## Accessibility

- **Screen Reader Support**: Proper ARIA labels and descriptions
- **Keyboard Navigation**: Full keyboard accessibility
- **Color Contrast**: Meets WCAG guidelines
- **Error Announcements**: Validation errors are announced to screen readers

## Browser Support

- Modern browsers with ES2020 support
- Geolocation API support (with fallbacks)
- Session Storage support (with graceful degradation)

## Future Enhancements

- Offline support with service workers
- Progressive web app features
- Advanced address validation
- Multi-language support
- Enhanced accessibility features