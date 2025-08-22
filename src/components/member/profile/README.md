# Member Profile Components

This directory contains the modularized member profile components following React best practices.

## Directory Structure

```
src/components/member/profile/
├── index.ts                    # Main export file
├── ProfilePage.tsx            # Main profile page component
├── ProfileSidebar.tsx         # Left sidebar with profile info and stats
├── ProfileActionBar.tsx       # Edit/Save/Cancel action buttons
├── ui/                        # Reusable UI components
│   ├── Section.tsx           # Section wrapper component
│   ├── FormControls.tsx      # Input, Select, Textarea, Label
│   ├── Chip.tsx              # Selectable chip component
│   ├── Toggle.tsx            # Toggle switch and notification row
│   └── SmallComponents.tsx   # Small utility components (Row, CameraBadge)
└── sections/                  # Form section components
    ├── PersonalInformationSection.tsx
    ├── HealthFitnessSection.tsx
    ├── LifestyleScheduleSection.tsx
    ├── GoalsMotivationSection.tsx
    └── NotificationSection.tsx

src/types/member/
└── profile.ts                 # TypeScript type definitions

src/lib/member/
└── profile-utils.ts          # Utility functions for data transformation
```

## Usage

```tsx
import ProfilePage from "@/components/member/profile/ProfilePage";

export default ProfilePage;
```

## Component Architecture

### 1. **ProfilePage.tsx** (Main Container)
- Handles state management (editing mode, draft data)
- API calls and data fetching
- Coordinates between all child components
- Loading and error states

### 2. **ProfileSidebar.tsx** (Profile Info Display)
- User avatar and name display
- Membership plan and status
- Member statistics (since date, check-ins, classes)
- Subscription status handling

### 3. **ProfileActionBar.tsx** (Action Controls)
- Edit/Save/Cancel button logic
- State-aware button rendering
- Loading states for save operations

### 4. **Section Components** (Form Sections)
Each section is a self-contained component:
- **PersonalInformationSection**: Basic user info, email, phone, etc.
- **HealthFitnessSection**: Health goals, medical conditions, fitness data
- **LifestyleScheduleSection**: Occupation, workout preferences, schedule
- **GoalsMotivationSection**: Fitness goals and motivation tracking
- **NotificationSection**: Communication preferences

### 5. **UI Components** (Reusable UI)
- **Section**: Wrapper for form sections with title and icon
- **FormControls**: Styled input, select, textarea, and label components
- **Chip**: Multi-select chip component for tags/categories
- **Toggle**: Switch component for boolean settings
- **SmallComponents**: Utility components (Row for key-value pairs, icons)

## Key Features

### ✅ **Modular Architecture**
- Each component has a single responsibility
- Easy to test and maintain
- Reusable across different parts of the application

### ✅ **Type Safety**
- Comprehensive TypeScript types
- Proper prop interfaces for all components
- Type-safe data transformations

### ✅ **Separation of Concerns**
- Data transformation logic in utility functions
- Type definitions in dedicated files
- UI components separate from business logic

### ✅ **Consistent Styling**
- Shared design system through reusable UI components
- Consistent form control styling
- Dark mode support

### ✅ **Accessibility**
- Proper ARIA attributes
- Keyboard navigation support
- Screen reader friendly

## Data Flow

1. **API Data** → **ProfilePage** (main container)
2. **Raw API Data** → **Utility Functions** → **Transformed Data**
3. **Transformed Data** → **Child Components** (sidebar, sections)
4. **User Input** → **Draft State** → **API Transformation** → **Save**

## Utility Functions

### Data Transformation
- `transformApiDataToFormData()`: Converts API response to form-friendly format
- `transformFormDataToApiData()`: Converts form data to API payload format
- `formatDate()`: Consistent date formatting
- `getDisplayName()`: User name display logic

## Best Practices Implemented

1. **Component Composition**: Small, focused components that do one thing well
2. **Props Interface**: Clear, typed interfaces for all component props
3. **Single Responsibility**: Each component handles one aspect of the profile
4. **Reusability**: UI components can be used in other parts of the app
5. **Error Handling**: Proper error states and loading indicators
6. **Performance**: Optimized re-renders through proper state management

## Future Enhancements

- [ ] Add form validation with schema libraries (Zod, Yup)
- [ ] Implement optimistic updates for better UX
- [ ] Add image upload functionality for profile pictures
- [ ] Create Storybook stories for UI components
- [ ] Add unit tests for utility functions and components
- [ ] Implement analytics tracking for user interactions
